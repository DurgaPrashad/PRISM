# Reference analysis

Intelligent human activity understanding and procedural error detection using Vision Transformers (ViT).

Papers and official repositories were read before implementation. No reference source code is copied into PRISM.

## Comparison

| | PREGO (CVPR 2024) | EgoPER / EgoPED (CVPR 2024) | GTG2Vid (ICCV 2025) | PRISM |
|---|---|---|---|---|
| Question answered | Is the current step a mistake? | Which frames deviate? | Which frames deviate, and what type of error? | Which step is wrong, in what way, and why? |
| Online (causal) | Yes | No | No | Yes for recognition and order alerts; the omission list is complete at the end of the video |
| Visual features | Pre-extracted TSN features | I3D, optional object graph | VideoCLIP | DINOv2 ViT-S/14, or EgoVLP (TimeSformer) |
| Temporal model | MiniROAD (recurrent) | ActionFormer, MSTCN++ or DiffAct | DiffAct | Causal transformer, 0.38 M parameters |
| Procedure knowledge | LLM anticipates the next symbol | None for execution errors; edit distance to training sequences for omissions | Generalized task graph, offline dynamic programming | Task graph as a soft constraint in a causal beam filter |
| Error evidence | Recognized step differs from anticipated step | Distance to contrastive step prototypes | Dropped frames, then similarity to LLM-written error descriptions | Next-step surprise + prototype distance + graph violation |
| Threshold | None (mismatch) | mean + gamma x std per step, gamma tuned | Dropping costs eta, tau | Split-conformal quantile on normal videos |
| Training data | Correct procedures only | Correct videos only | Correct videos only | Correct videos only |

## How PREGO detects mistakes
MiniROAD classifies the current action from past frames; repeated labels are collapsed. A pre-trained LLM receives example correct sequences and the steps so far as symbols and predicts the next symbol. A disagreement is a mistake.
Reported F1 with predicted recognition: 41.8 on Assembly101-O and 12.0 on Epic-tent-O (MiniROAD + LLaMA). The authors report about 0.02 fps and name recognition as the main bottleneck.

**What PRISM changes.** The mismatch is replaced by a calibrated surprise value, so one plausible alternative order is not an alarm. An explicit graph gives a reason ("step X must come first"). No LLM is needed at run time.

## Vision transformer choice

| Backbone | Input | Weights licence | Observation |
|---|---|---|---|
| VideoMAE ViT-S/B | 16-frame clips | CC BY-NC 4.0 (repository) | ViT-B: 86 M parameters, 1469 ms per 2 s step on 4 vCPU. Selectable for feature extraction |
| TimeSformer ViT-B | 8-frame clips | CC BY-NC 4.0 (repository) | 121 M parameters, 1771 ms per step. Selectable; evaluated here through published EgoVLP features |
| **DINOv2 ViT-S/14** | single frames | Apache-2.0 | 22 M parameters, 60 ms per step, 24 MB in int8, permissive licence. **Selected** |

DINOv2 sees single frames. Time is modelled by the causal transformer on top, a factorised design similar in spirit to ViViT model 2.

## Repository licences (checked 23 December 2026)

| Repository | Licence | Use in PRISM |
|---|---|---|
| aleflabo/PREGO | MIT | read only |
| robert80203/EgoPER_official | no licence file | read only, method re-implemented from the paper |
| robert80203/GTG2Vid | no licence file | read only |
| MCG-NJU/VideoMAE | CC BY-NC 4.0 | code not used; weights optional, downloaded by the user |
| facebookresearch/TimeSformer | CC BY-NC 4.0 | code not used |
| CaptainCook4D/annotations | MIT | annotation JSON and task graphs redistributed in `datasets/` |
| CaptainCook4D videos | Apache-2.0 (project page) | streamed, never redistributed |
| assembly-101 annotations | CC BY-NC 4.0 | not used |

## Research gap
1. Offline graph alignment (GTG2Vid) cannot warn during the task, and a hard graph constraint pushes an executed wrong order back to a legal one.
2. Online detection (PREGO) gives a yes/no mismatch without a reason and without a controlled false-alarm rate.
3. Prototype methods (EgoPED) see appearance deviations but not order errors.
4. None of these runs on a user's own device.

PRISM targets the combination: causal, graph-aware, calibrated, explainable, and light.

## Not claimed as new
DINOv2, transformers, ALiBi bias, task graphs, step prototypes, beam search and conformal prediction are prior work. The contribution is their causal combination, the late-step rule, the calibrated score and the evaluation.
