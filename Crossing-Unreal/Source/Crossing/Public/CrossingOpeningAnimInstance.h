#pragma once
#include "CoreMinimal.h"
#include "Animation/AnimInstance.h"
#include "CrossingOpeningAnimInstance.generated.h"

UENUM(BlueprintType)
enum class ECrossingMotionState:uint8 {
 Idle=0,Walk,Run,Jump,Fall,Land,Climb,Vault,Cast,Guard,Dodge,React
};

// Native data parent for an artist-authored, skeleton-specific AnimBlueprint.
// It deliberately does not replace an existing Animation Blueprint or animation graph.
UCLASS(Blueprintable,Transient)
class CROSSING_API UCrossingOpeningAnimInstance:public UAnimInstance{
 GENERATED_BODY()
public:
 virtual void NativeUpdateAnimation(float DeltaSeconds)override;
 UPROPERTY(BlueprintReadOnly,Category="Crossing|Motion") ECrossingMotionState MotionState=ECrossingMotionState::Idle;
 UPROPERTY(BlueprintReadOnly,Category="Crossing|Motion") float GroundSpeed=0.f;
 UPROPERTY(BlueprintReadOnly,Category="Crossing|Motion") float VerticalSpeed=0.f;
 UPROPERTY(BlueprintReadOnly,Category="Crossing|Motion") float TraversalProgress=0.f;
 UPROPERTY(BlueprintReadOnly,Category="Crossing|Motion") bool bAirborne=false;
 UPROPERTY(BlueprintReadOnly,Category="Crossing|Motion") bool bSprinting=false;
};
