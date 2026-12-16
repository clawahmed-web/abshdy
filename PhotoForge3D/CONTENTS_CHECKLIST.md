# V0.18 source reconciliation — verified

V0.17 baseline fully imported at ee3d6a4267f6bdfdead0d0446652120c24447941 (70 original source blobs and 108 import items). V0.18-A through F tracked in distinct commits. At 7cb67b640a21bec74f249e4b0699494bc8ec263a, all 87 expected source files match the tested local Git blobs, no extra/missing paths. See V018_SOURCE_GIT_BLOBS.txt. All 137 Go tests passed in three local runs; 10 Python tests passed; Windows x64 cross-build passed. GitHub releases separately built by CI; native hardware and live AI quality remain unverified.
