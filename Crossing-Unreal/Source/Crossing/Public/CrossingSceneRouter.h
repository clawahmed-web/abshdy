#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "CrossingSceneRouter.generated.h"
UCLASS(Blueprintable)
class CROSSING_API ACrossingSceneRouter:public AActor{
 GENERATED_BODY()
public:
 virtual void BeginPlay() override;
 virtual void EndPlay(const EEndPlayReason::Type Reason) override;
 UFUNCTION(BlueprintCallable) bool RouteCurrentScene();
 UPROPERTY(EditAnywhere,BlueprintReadWrite) bool bTeleportPlayer=false;
 UFUNCTION(BlueprintImplementableEvent) void OnSceneUnavailable(FName SceneId);
private:
 UFUNCTION() void NodeChanged(FName NodeId);
};
