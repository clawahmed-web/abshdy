#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "CrossingSceneAnchor.generated.h"
UCLASS(Blueprintable)
class CROSSING_API ACrossingSceneAnchor:public AActor{
 GENERATED_BODY()
public:
 ACrossingSceneAnchor();
 UPROPERTY(EditInstanceOnly,BlueprintReadOnly) FName SceneId;
 UFUNCTION(BlueprintImplementableEvent) void OnSceneEntered(FName NodeId);
};
