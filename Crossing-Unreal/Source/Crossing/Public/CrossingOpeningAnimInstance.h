#pragma once
#include "CoreMinimal.h"
#include "Animation/AnimInstance.h"
#include "CrossingOpeningAnimInstance.generated.h"

class UAnimSequence;

UENUM(BlueprintType)
enum class ECrossingMotionState:uint8 {
 Idle=0,Walk,Run,Jump,Fall,Land,Climb,Vault,Cast,Guard,Dodge,React
};

UENUM(BlueprintType)
enum class ECrossingCivilianState:uint8 { Rest=0,Routine,Greet,Wait };

// Native data parent for an artist-authored, skeleton-specific AnimBlueprint.
// It deliberately does not replace an existing Animation Blueprint or animation graph.
UCLASS(Blueprintable,Transient)
class CROSSING_API UCrossingOpeningAnimInstance:public UAnimInstance{
 GENERATED_BODY()
public:
 virtual void NativeUpdateAnimation(float DeltaSeconds)override;
 // Populate on each skeleton-specific AnimBlueprint; the graph consumes ActiveMotionClip.
 UPROPERTY(EditDefaultsOnly,BlueprintReadOnly,Category="Crossing|Clips") TMap<ECrossingMotionState,TObjectPtr<UAnimSequence>> MotionClips;
 UPROPERTY(Transient,BlueprintReadOnly,Category="Crossing|Clips") TObjectPtr<UAnimSequence> ActiveMotionClip;
 UPROPERTY(Transient,BlueprintReadOnly,Category="Crossing|Clips") bool bLoopActiveMotionClip=false;
 UPROPERTY(Transient,BlueprintReadOnly,Category="Crossing|Clips") bool bMotionClipFallback=false;
 UPROPERTY(Transient,BlueprintReadOnly,Category="Crossing|Clips") int32 ActiveMotionIndex=0;
 UPROPERTY(Transient,BlueprintReadOnly,Category="Crossing|Clips") float WalkPlayRate=1.f;
 UPROPERTY(Transient,BlueprintReadOnly,Category="Crossing|Clips") float RunPlayRate=1.f;
 UPROPERTY(BlueprintReadOnly,Category="Crossing|Motion") ECrossingMotionState MotionState=ECrossingMotionState::Idle;
 UPROPERTY(BlueprintReadOnly,Category="Crossing|Motion") float GroundSpeed=0.f;
 UPROPERTY(BlueprintReadOnly,Category="Crossing|Motion") float VerticalSpeed=0.f;
 UPROPERTY(BlueprintReadOnly,Category="Crossing|Motion") float TraversalProgress=0.f;
 UPROPERTY(BlueprintReadOnly,Category="Crossing|Motion") bool bAirborne=false;
 UPROPERTY(BlueprintReadOnly,Category="Crossing|Motion") bool bSprinting=false;
 UPROPERTY(BlueprintReadOnly,Category="Crossing|Civilian") bool bCivilian=false;
 UPROPERTY(BlueprintReadOnly,Category="Crossing|Civilian") ECrossingCivilianState CivilianState=ECrossingCivilianState::Rest;
 UPROPERTY(BlueprintReadOnly,Category="Crossing|Civilian") bool bUsingNavPath=false;
private:
 void RefreshMotionClip();
};
