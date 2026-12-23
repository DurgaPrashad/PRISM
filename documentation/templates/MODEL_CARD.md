# Model card

Intelligent human activity understanding and procedural error detection using Vision Transformers (ViT).

**Model.** Vision Transformer DINOv2 ViT-S/14 (frozen, int8, Apache-2.0, [Xenova/dinov2-small](https://huggingface.co/Xenova/dinov2-small)) followed by the PRISM temporal head (this repository, 477,815 parameters, int8, {{SizeHead}} MB).

**Input.** One RGB frame every 2 s, stretched to 224 x 224. **Output.** Activity, step and next-step probabilities, step segments, error score, category, reason.

**Training data.** Correct recordings of Microwave Egg Sandwich, Breakfast Burritos, Cucumber Raita, Ramen and Spiced Hot Chocolate from CaptainCook4D. The released head is fold 0: 23 training videos, 8 calibration videos.

**Measured** (mean of {{NFold}} folds): step frame accuracy {{TASAccFin}}%, segment F1@0.5 {{TASFFin}}%, error AUROC {{DetAUC}}% with known boundaries, {{EAUC}}% fully automatic, activity accuracy {{ActAcc}}%.

**Speed.** {{LatEnc}} ms per frame on {{Threads}} CPU threads, {{Macs}} G multiply-accumulates per frame.

**Intended use.** Research and teaching. **Not intended** for safety-critical supervision, for judging workers, or for procedures other than the five above without new data.

**Known failure modes.** Unfamiliar kitchens, steps that look alike, small mistakes such as wrong amounts, videos that are not egocentric.

**Privacy.** The website processes video on the user's device. The API deletes each upload after analysis.
