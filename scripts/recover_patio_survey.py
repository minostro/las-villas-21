"""Recover the entrance walk's camera path and check the provisional gate depth.

Run in an empty scratch directory with opencv-python, numpy and pycolmap 4.2:
  python scripts/recover_patio_survey.py site/walkthroughs/IMG_2958.mp4 SCRATCH

The portal base, the 3.10 m setback between the two printed facade lines, and
two views of the same circular drain are independent landmarks in the fit.
Coordinates reported here use metres, with the hall face at street depth zero.
"""
import argparse
from pathlib import Path

import cv2
import numpy as np
import pycolmap as pc


def reconstruct(video, work):
    images, models, db = work / "images", work / "models", work / "features.db"
    images.mkdir(parents=True)
    models.mkdir()
    capture = cv2.VideoCapture(str(video))
    for frame in range(0, 856, 10):
        capture.set(cv2.CAP_PROP_POS_FRAMES, frame)
        ok, photo = capture.read()
        if not ok or photo.shape[:2] != (910, 512):
            raise ValueError(f"Expected upright 512 × 910 footage at frame {frame}")
        cv2.imwrite(str(images / f"{frame:04}.jpg"), photo, [cv2.IMWRITE_JPEG_QUALITY, 97])
    capture.release()
    extract = pc.FeatureExtractionOptions({"num_threads": 4})
    extract.sift.max_num_features = 3200
    camera = pc.ImageReaderOptions({"camera_model": "SIMPLE_RADIAL", "camera_params": "410,256,455,0"})
    pc.extract_features(db, images, camera_mode=pc.CameraMode.SINGLE, reader_options=camera,
                        extraction_options=extract, device=pc.Device.cpu)
    pc.match_sequential(db, matching_options=pc.FeatureMatchingOptions({"num_threads": 4}),
                        pairing_options=pc.SequentialPairingOptions({"overlap": 10, "loop_detection": False}),
                        device=pc.Device.cpu)
    options = pc.IncrementalPipelineOptions()
    options.num_threads = 4
    solutions = pc.incremental_mapping(db, images, models, options=options)
    return max(solutions.values(), key=lambda r: r.num_reg_images())


def register_ground(reconstruction):
    frames = {int(Path(i.name).stem): i for i in reconstruction.images.values()}
    patches = [(450, (8,656,505,893)), (230, (8,615,505,896)), (20, (7,629,505,900))]
    points = []
    for frame, (left,top,right,bottom) in patches:
        for point in frames[frame].points2D:
            x,y = point.xy
            if point.has_point3D() and left < x < right and top < y < bottom:
                points.append(reconstruction.points3D[point.point3D_id].xyz)
    points = np.array(points)
    # Normalize the tolerance to camera-path extent. COLMAP solutions have
    # arbitrary scale, including when rerunning with another initial pair.
    centers = np.array([i.projection_center() for i in frames.values()])
    tolerance = .025 * np.linalg.norm(np.ptp(centers, axis=0))
    rng = np.random.default_rng(42)
    best = None
    for _ in range(700):
        a,b,c = points[rng.choice(len(points), 3, replace=False)]
        normal = np.cross(b-a,c-a)
        if np.linalg.norm(normal) < 1e-6:
            continue
        normal /= np.linalg.norm(normal)
        inside = abs((points-a) @ normal) < tolerance
        if best is None or inside.sum() > best.sum():
            best = inside
    ground = points[best]
    _,_,axes = np.linalg.svd(ground-ground.mean(axis=0))
    up = axes[-1]
    if frames[450].cam_from_world().rotation.matrix()[1] @ up > 0:
        up = -up
    offset = np.median(points @ up)

    def on_floor(frame, xy):
        image = frames[frame]
        center = image.projection_center()
        normalized = reconstruction.cameras[image.camera_id].cam_from_img(np.array(xy, dtype=float))
        ray = image.cam_from_world().rotation.matrix().T @ np.r_[normalized, 1.]
        return center + ray * (offset-center@up) / (ray@up)

    directions = []
    for left,right in [((99,490),(213,489)), ((282,451),(394,451))]:
        along = on_floor(450,right) - on_floor(450,left)
        directions.append(along / np.linalg.norm(along))
    across = np.mean(directions, axis=0)
    across /= np.linalg.norm(across)
    street = np.cross(up, across)
    if frames[450].cam_from_world().rotation.matrix()[2] @ street > 0:
        street = -street
    hall = on_floor(450, (278,490))
    kitchen = on_floor(450, (300,451))
    scale = 3.10 / ((hall-kitchen)@street)
    basis = np.stack([across,up,street],axis=1) * scale
    metric = lambda p: (p-hall)@basis
    cabinet = metric(on_floor(20,(398,576)))
    drain = [metric(on_floor(450,(437,590))), metric(on_floor(230,(286,559)))]
    print(f"{len(frames)} registered cameras, {reconstruction.num_points3D()} triangulated features")
    print(f"Hall to utility front {cabinet[2]:.2f} m. Gate leaf ~{cabinet[2]+.39:.1f} m with portal recess.")
    print(f"Drain discrepancy between two frames {np.linalg.norm(drain[1]-drain[0]):.2f} m")
    return frames, metric


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("video", type=Path)
    parser.add_argument("scratch", type=Path)
    args = parser.parse_args()
    if args.scratch.exists() and any(args.scratch.iterdir()):
        parser.error("Use an empty scratch directory for the COLMAP database and frames")
    model = reconstruct(args.video, args.scratch)
    frames, metric = register_ground(model)
    poses = [[number/30,*metric(frames[number].projection_center())] for number in sorted(frames)]
    np.savetxt(args.scratch / "metric-cameras.csv", poses, delimiter=",", fmt="%.5f",
               header="seconds,x_from_hall_corner_m,height_m,depth_from_hall_m",comments="")
