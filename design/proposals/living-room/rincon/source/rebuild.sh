#!/bin/zsh
set -eu
HERE="${0:A:h}"
PIXELS=1450 SAMPLES=56 TAG=salon SHOTS="full room open plan wide" OPTIONS="A B C D" "${PY:-python3}" -B "$HERE/corner.py"
PIXELS=1160 SAMPLES=36 TAG=salon SHOTS="full room plan wide" OPTIONS="0" "${PY:-python3}" -B "$HERE/corner.py"
PIXELS=1250 SAMPLES=36 TAG=salon SHOTS="full room service plan open whole wide reverse" OPTIONS="H G F E" "${PY:-python3}" -B "$HERE/corner.py"
PIXELS=1230 SAMPLES=32 TAG=salon SHOTS="place finish angle whole wall" OPTIONS="J K L M" "${PY:-python3}" -B "$HERE/corner.py"
