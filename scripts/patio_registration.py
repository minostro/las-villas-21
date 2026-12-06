"""Transfer the courtyard atlas from its provisional boundary to the measured photo fit."""


def street_corners(corners):
    # The hall face is fixed by the plan at 705. The 2958 walkthrough places
    # the gate about 5.6 m beyond it (873), 1.5 m past the initial atlas (828).
    # Stretch the length of the yard. Keep the recess, pier, soffit and the
    # spacing of objects beyond the gate rigid from the utility face onward.
    def street_y(y):
        return round(y + 45 * max(0, min(1, (y - 705) / (816.18 - 705))), 4)

    return [[x, height, street_y(y)] for x, height, y in corners]
