# Model card

Intelligent human activity understanding and procedural error detection using Vision Transformers (ViT).

**Model.** Vision Transformer DINOv2 ViT-S/14 (frozen, int8, Apache-2.0, [Xenova/dinov2-small](https://huggingface.co/Xenova/dinov2-small)) followed by the PRISM temporal head (this repository, 477,815 parameters, int8, 0.56 MB).

**Input.** One RGB frame every 2 s, stretched to 224 x 224. **Output.** Activity, step and next-step probabilities, step segments, error score, category, reason.

**Training data.** Correct recordings of Microwave Egg Sandwich, Breakfast Burritos, Cucumber Raita, Ramen and Spiced Hot Chocolate from CaptainCook4D. The released head is fold 0: 23 training videos, 8 calibration videos.

**Measured** (mean of 5 folds): step frame accuracy 39.3%, segment F1@0.5 21.5%, error AUROC 65.1% with known boundaries, 53.9% fully automatic, activity accuracy 37.8%.

**Speed.** 45 ms per frame on 4 CPU threads, 6.1 G multiply-accumulates per frame.

**Intended use.** Research and teaching. **Not intended** for safety-critical supervision, for judging workers, or for procedures other than the five above without new data.

**Known failure modes.** Unfamiliar kitchens, steps that look alike, small mistakes such as wrong amounts, videos that are not egocentric.

**Privacy.** The website processes video on the user's device. The API deletes each upload after analysis.
