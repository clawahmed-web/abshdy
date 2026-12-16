# V0.17 source reconciliation — COMPLETE

All 108 imported files (70 source files, 38 other files) verified byte-for-byte at ee3d6a4267f6bdfdead0d0446652120c24447941 against the V0.17 archive manifest. Original archive SHA256: 3f2f5b11ac38c335d02efe98863a9f41944e1e33844c29104e35a205b79566a8.

Current source at 153295f148313b9da2172e1716791fb3e0055cc5 includes V0.18-A: one intentionally modified original file and two new source/test files. All 72 expected source paths verified, no missing files. Original V0.17 remains recoverable by commit SHA. Local tests used the same blob contents as the remote commit; no GitHub Actions run or native Windows GUI test has been performed. EXE and original sample images remain outside Git history.

| File | Status | Baseline blob | Current blob |
|---|---|---|---|
| source/advanced.go | MATCH | 4aa05a508b32b55b38dcffcb6f34865d1b1d8f90 | 4aa05a508b32b55b38dcffcb6f34865d1b1d8f90 |
| source/advanced_test.go | MATCH | cf44c43bb34c7d1802a477015a6f4e814d4ec838 | cf44c43bb34c7d1802a477015a6f4e814d4ec838 |
| source/advanced_windows.go | MATCH | 936ee28b50c5aa8abbcf8703a58855a3bc0ff73a | 936ee28b50c5aa8abbcf8703a58855a3bc0ff73a |
| source/ai.go | MATCH | a96f09dfa0d6aae0fc7f0c47bf07731d7c72e0bb | a96f09dfa0d6aae0fc7f0c47bf07731d7c72e0bb |
| source/ai_linux.go | MATCH | 0afbd2b36786b593e0434a170b680c30d1d93981 | 0afbd2b36786b593e0434a170b680c30d1d93981 |
| source/ai_test.go | MATCH | 7984bff4c6e0f0eb4f30149ffade6439ac694e6e | 7984bff4c6e0f0eb4f30149ffade6439ac694e6e |
| source/ai_windows.go | MATCH | 3ace04f2505dbe63da6a66dd46c3799f4cdd563e | 3ace04f2505dbe63da6a66dd46c3799f4cdd563e |
| source/animation16.go | MATCH | 8da9b817ce9aef75aff4c8cf862b8bc1ea407c8c | 8da9b817ce9aef75aff4c8cf862b8bc1ea407c8c |
| source/animation17.go | MATCH | 21d45ab0f4de2edc17e05e77cd7317699e450ac9 | 21d45ab0f4de2edc17e05e77cd7317699e450ac9 |
| source/boolean_voxel.go | MATCH | c29c989a39978fab25f82bcea9d465250ae78b0c | c29c989a39978fab25f82bcea9d465250ae78b0c |
| source/go.mod | MATCH | 557ba0ae24577da7998bda1133448ec181c34a04 | 557ba0ae24577da7998bda1133448ec181c34a04 |
| source/layers.go | MATCH | 24027c96bd09d2579816465af5418900b3acf413 | 24027c96bd09d2579816465af5418900b3acf413 |
| source/layers_test.go | MATCH | 21bfad613cd195904874fe03b4b34896ef11090c | 21bfad613cd195904874fe03b4b34896ef11090c |
| source/local_resize.go | MATCH | 8fbf8cc1581ef06108213992a78f92b744d7cd4e | 8fbf8cc1581ef06108213992a78f92b744d7cd4e |
| source/local_resize_test.go | MATCH | ad039bcaf6386d6ccbac666715a7918b232685d3 | ad039bcaf6386d6ccbac666715a7918b232685d3 |
| source/main_windows.go | MATCH | 9b7facc497991f117ee71bc21505fb78ab01b8bd | 9b7facc497991f117ee71bc21505fb78ab01b8bd |
| source/maps17.go | MATCH | 06053b736f426ac9635a22651d2f161daaa665ca | 06053b736f426ac9635a22651d2f161daaa665ca |
| source/material16.go | MATCH | 6c6d19bcb35d796f291e7eea65303b370e18b871 | 6c6d19bcb35d796f291e7eea65303b370e18b871 |
| source/mesh.go | MATCH | bf9034eb7697f5a8fd095ec63f4ec8fe0b485d68 | bf9034eb7697f5a8fd095ec63f4ec8fe0b485d68 |
| source/mesh_test.go | MATCH | bde81ed460785e9392e55ee5496053f3f091302f | bde81ed460785e9392e55ee5496053f3f091302f |
| source/modeling.go | MATCH | 1331431eedf932893cf16531c64a4ff43d9ad8b1 | 1331431eedf932893cf16531c64a4ff43d9ad8b1 |
| source/modeling_test.go | MATCH | d4bae2629292519f7f76df8b328aa082db7695cd | d4bae2629292519f7f76df8b328aa082db7695cd |
| source/modeling_windows.go | MATCH | 5a8be3619065ab0c57a52ebb01745a1cdee3119c | 5a8be3619065ab0c57a52ebb01745a1cdee3119c |
| source/neural_material.go | MATCH | 8129ef550e85bc92c10aee96d3e74fa8f0a8019c | 8129ef550e85bc92c10aee96d3e74fa8f0a8019c |
| source/neural_material_test.go | MATCH | 92df1d6e0f26beefeffd941af1da2e37e3516f8f | 92df1d6e0f26beefeffd941af1da2e37e3516f8f |
| source/paint16.go | MATCH | a6bb9d452292d341f1088d2e5233e4da49523067 | a6bb9d452292d341f1088d2e5233e4da49523067 |
| source/paint16_windows.go | MATCH | 985c01911a386222a64fff9a37027adee6cae367 | 985c01911a386222a64fff9a37027adee6cae367 |
| source/precision.go | MATCH | 3c97ecee8501bcfbefdd880cf51726025ea0f4d9 | 3c97ecee8501bcfbefdd880cf51726025ea0f4d9 |
| source/precision_test.go | MATCH | 6d8d28605b9899cddb698cdbb21543555374635d | 6d8d28605b9899cddb698cdbb21543555374635d |
| source/precision_windows.go | MATCH | 8e6e7503c2ff94fe6d0a19214a17e5aed86a709b | 8e6e7503c2ff94fe6d0a19214a17e5aed86a709b |
| source/quality_test.go | MATCH | f3db43d4521b6ace27f34ddd4e24df1d825384ba | f3db43d4521b6ace27f34ddd4e24df1d825384ba |
| source/render.go | MATCH | 79b135db0fb429fd0f10e01850f22a84fba96617 | 79b135db0fb429fd0f10e01850f22a84fba96617 |
| source/repair.go | MATCH | 4ded483bdb5dbc2996e2d42ca5da770daddf1dfb | 4ded483bdb5dbc2996e2d42ca5da770daddf1dfb |
| source/repair_test.go | MATCH | 442388f0ed8c40a8ac212b57e9b8c743806b795a | 442388f0ed8c40a8ac212b57e9b8c743806b795a |
| source/runtime_assets/generate.py | MATCH | 337e55ca4deb9718d84c4edd7645794e705d91b9 | 337e55ca4deb9718d84c4edd7645794e705d91b9 |
| source/runtime_assets/mesh_bridge.py | MATCH | 622488b221c2da0f19c7cb7dd34db85029de88fa | 622488b221c2da0f19c7cb7dd34db85029de88fa |
| source/runtime_assets/paint_existing.py | MATCH | 6166f57db13b609f669b4799f6db5e2bc319aebc | 6166f57db13b609f669b4799f6db5e2bc319aebc |
| source/runtime_assets/quality.py | MATCH | 051cf1b177ca47e46917c5cd70a04a07c60df1d6 | 051cf1b177ca47e46917c5cd70a04a07c60df1d6 |
| source/runtime_assets/quality_requirements.txt | MATCH | 80c0e9c040616adad60cd17b5ba6ea10737431de | 80c0e9c040616adad60cd17b5ba6ea10737431de |
| source/runtime_assets/requirements.txt | MATCH | d16105332f9ba00bccefb45dfa632d75589f7648 | d16105332f9ba00bccefb45dfa632d75589f7648 |
| source/runtime_assets/setup.py | MATCH | ef0e83c448baca2cf9b0761f9821297dfa6714b3 | ef0e83c448baca2cf9b0761f9821297dfa6714b3 |
| source/runtime_assets/torchmcubes.py | MATCH | 90d8e51d2edfa0cce9a473f869031a97de27ab5f | 90d8e51d2edfa0cce9a473f869031a97de27ab5f |
| source/runtime_lock_linux.go | MATCH | 9744bc15a42b9e1374fb9dc55c7754c889e04e33 | 9744bc15a42b9e1374fb9dc55c7754c889e04e33 |
| source/runtime_lock_windows.go | MATCH | 3925676017aafdd22db876940124d24d61f50388 | 3925676017aafdd22db876940124d24d61f50388 |
| source/runtime_manager.go | MATCH | d91a927215339729f04f5b9399da6c5797a71257 | d91a927215339729f04f5b9399da6c5797a71257 |
| source/runtime_manager_test.go | MATCH | 309386524520e946c2afaf9617fcb4ce8a8fcd96 | 309386524520e946c2afaf9617fcb4ce8a8fcd96 |
| source/runtime_reuse_linux_test.go | MATCH | 67fa9cdecaad42532af3e29fccef41b52ef02685 | 67fa9cdecaad42532af3e29fccef41b52ef02685 |
| source/scene15.go | MATCH | d9b80971682a0f67cfc27f8f5fe029643a6c49b4 | d9b80971682a0f67cfc27f8f5fe029643a6c49b4 |
| source/scene15_render.go | MATCH | 65b6b8d4bb5d7724957eab6c69cad56d1d2d7db0 | 65b6b8d4bb5d7724957eab6c69cad56d1d2d7db0 |
| source/scene15_test.go | MATCH | 565e74a0821578df08e11d87b1a39166cc817464 | 565e74a0821578df08e11d87b1a39166cc817464 |
| source/scene15_windows.go | MATCH | 76621fe2248f51ebc364f286f645a9e9a926d849 | 76621fe2248f51ebc364f286f645a9e9a926d849 |
| source/studio.go | MATCH | af5b9d17a49a06fbf7ad16121a32633dfa187df9 | af5b9d17a49a06fbf7ad16121a32633dfa187df9 |
| source/studio14.go | MATCH | 24dbd3273c0ea00f14daba1acc74eb5ba9f01305 | 24dbd3273c0ea00f14daba1acc74eb5ba9f01305 |
| source/studio14_extra.go | MATCH | 889cd5cf9f82a859f606381ae9974463e79d3123 | 889cd5cf9f82a859f606381ae9974463e79d3123 |
| source/studio14_test.go | MATCH | 4c07f399a3840a59f0b4fd01eee3b431443bf333 | 4c07f399a3840a59f0b4fd01eee3b431443bf333 |
| source/studio14_windows.go | MATCH | 2b24b09ef3186b084a6440724555ee3a4248dbcd | 2b24b09ef3186b084a6440724555ee3a4248dbcd |
| source/studio16_test.go | MATCH | a43a7d5e2e0cb16be26ea00fc54414249b30eed4 | a43a7d5e2e0cb16be26ea00fc54414249b30eed4 |
| source/studio16_windows.go | MATCH | 852d1eda5b444023997e7ccf2744eb1937a988c1 | 852d1eda5b444023997e7ccf2744eb1937a988c1 |
| source/studio17.go | MATCH | b789068063e2a669d53764716d3655481d366b8e | b789068063e2a669d53764716d3655481d366b8e |
| source/studio17_test.go | MATCH | e82c13d473949a792ee7db3dd699b59eabd9f041 | e82c13d473949a792ee7db3dd699b59eabd9f041 |
| source/studio17_windows.go | V0.18-A updated | c4bc4dcb2a2d7286c2166905790e9a3d2432eb61 | 619a8e06e37b169b029f85dffc77ec62c569a487 |
| source/studio_test.go | MATCH | 7dd67b2b9b0d1c88ce60b2718150cf4b90f9f463 | 7dd67b2b9b0d1c88ce60b2718150cf4b90f9f463 |
| source/surface_material.go | MATCH | 1b3c6e3000f1c2fc348ba085a2438d19295cbda8 | 1b3c6e3000f1c2fc348ba085a2438d19295cbda8 |
| source/surface_material_test.go | MATCH | 5bd30e567472c92167530d9a2bc35ff399f1c129 | 5bd30e567472c92167530d9a2bc35ff399f1c129 |
| source/surface_pick.go | MATCH | c22f175c83827038baea3edec502be33c3514dbc | c22f175c83827038baea3edec502be33c3514dbc |
| source/surface_pick_test.go | MATCH | f747632411627beb2e972bbc228f34ea7a49756a | f747632411627beb2e972bbc228f34ea7a49756a |
| source/texture_cache16.go | MATCH | 9e409b88123d675bcec8700be99b43b9431819a7 | 9e409b88123d675bcec8700be99b43b9431819a7 |
| source/texture_export.go | MATCH | 9364b3c95bc6a993e6c43a49c5a724a10ac66de0 | 9364b3c95bc6a993e6c43a49c5a724a10ac66de0 |
| source/workspace.go | MATCH | d9c75ad4ca1151f3125af2bbe42f128dd48c5708 | d9c75ad4ca1151f3125af2bbe42f128dd48c5708 |
| source/workspace_test.go | MATCH | b7181e902285331e93126b4b5a8af922e90688fe | b7181e902285331e93126b4b5a8af922e90688fe |
| source/color18.go | V0.18-A added | — | 644312fe873d8e0fc8d2887d15976e4fb209ea08 |
| source/color18_test.go | V0.18-A added | — | 4f139f74b699a778cda3eb4e1452618d63c83ca5 |
