# Opening enemy behavior, motion states and traversal (partial)

This batch extends the existing fantasy-orb training encounter, not the canonical story. The virtual orb uses an explicit state policy (idle, drift, charge, pulse, recover, recoil and finished); movement and scale change with the phase. The HUD exposes the current phase. Player cast and damage feedback timers drive pose selection. Existing story NPCs, routes, rewards and checkpoint V8 remain unchanged.

## Character motion

Twelve stable motion states: Idle, Walk, Run, Jump, Fall, Land, Climb, Vault, Cast, Guard, Dodge, React. The character exposes motion ID, ground speed, sprint state and traversal progress to Blueprints. Landing has a short transition window. Temporary articulated proxy limbs show stylized motion/reaction poses; this is not a realistic rigged animation system.

UCrossingOpeningAnimInstance is a native Blueprintable UAnimInstance parent exposing a typed MotionState enum, GroundSpeed, VerticalSpeed, TraversalProgress, bAirborne and bSprinting. No skeleton-specific .uasset or animation sequences are manufactured. Existing character appearance profiles and existing Animation Blueprints are preserved.

To integrate authored art in UE5.9, create a skeleton-compatible Animation Blueprint (or reparent a compatible copy) using CrossingOpeningAnimInstance, connect the motion variables to the locomotion state machine / appropriate animation sequences, and assign that Animation Blueprint through the existing Khaled appearance profile. Confirm skeleton compatibility, transition blending, locomotion/landing and action pose playback in PIE. The native parent alone does not provide a rendered animation graph.

## Parkour

Existing authored climb/vault points retain swept movement and cancellation. The revised eased path separates vertical clearance, horizontal translation and vault descent; normalized progress is exposed for future animation synchronization. This is not arbitrary-surface climbing, IK, root motion or automatic ledge detection.

## Actually executed tests

From Crossing-Unreal, with the tested uploaded sources:
- g++ -std=c++17 -Wall -Wextra -Werror Tools/Test-OpeningMotion.cpp -o motion-test && ./motion-test
  PASS: 18100 orb phases, 3072 motion selections, 2002 traversal samples
- g++ -std=c++17 -Wall -Wextra -Werror Tools/Test-OpeningAction.cpp -o old-action-test && ./old-action-test
  PASS: 168 arena states, 2002 traversal samples and targeted checks

Git blob hashes of both test sources and their tested policy headers match the local copies. Source integration was also inspected. These are standalone policy tests, not an Unreal compile or PIE test.

## Remaining acceptance

UE5.9 editor/compiler unavailable in this session. Verify phase visuals, collision clearance and safe recovery, controls, reaction feedback, landing transitions, real skeleton/animation compatibility, and packaged builds. No full enemy AI/navmesh, skeletal animation asset, full patch acceptance, or new story content is claimed.
