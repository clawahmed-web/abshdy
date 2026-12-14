#pragma once
#include "CoreMinimal.h"
#include "Engine/DataAsset.h"
#include "CrossingAppearanceProfile.generated.h"
class USkeletalMesh;
class UAnimInstance;
UCLASS(BlueprintType)
class CROSSING_API UCrossingAppearanceProfile:public UDataAsset{
 GENERATED_BODY()
public:
 UPROPERTY(EditAnywhere,BlueprintReadOnly) FName CharacterId;
 UPROPERTY(EditAnywhere,BlueprintReadOnly) TSoftObjectPtr<USkeletalMesh> Body;
 UPROPERTY(EditAnywhere,BlueprintReadOnly) TSoftClassPtr<UAnimInstance> Animation;
 UPROPERTY(EditAnywhere,BlueprintReadOnly) FTransform MeshTransform=FTransform::Identity;
 UPROPERTY(EditAnywhere,BlueprintReadOnly,meta=(ClampMin="0")) int32 ForcedLOD=0;
};
