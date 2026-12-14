#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "CrossingInspectable.generated.h"
class UTextRenderComponent;
class USceneComponent;
UCLASS(Blueprintable)
class CROSSING_API ACrossingInspectable:public AActor{
 GENERATED_BODY()
public:
 ACrossingInspectable();
 virtual void BeginPlay()override;
 UPROPERTY(EditAnywhere,BlueprintReadWrite,Category="Crossing|Interaction") FText Label;
 UPROPERTY(EditAnywhere,BlueprintReadWrite,Category="Crossing|Interaction") FText Description;
 UPROPERTY(EditAnywhere,BlueprintReadWrite,Category="Crossing|Interaction") FName SceneId;
 UPROPERTY(EditAnywhere,BlueprintReadWrite,Category="Crossing|Interaction",meta=(ClampMin="50",ClampMax="500")) float Range=230.f;
 UFUNCTION(BlueprintPure) bool CanInspect(const AActor* Viewer)const;
 UFUNCTION(BlueprintPure) bool IsRelevant(const AActor* Viewer)const;
 UFUNCTION(BlueprintCallable) FText Inspect(AActor* Viewer);
 UFUNCTION(BlueprintImplementableEvent) void OnInspected(AActor* Viewer);
private:
 UPROPERTY() TObjectPtr<UTextRenderComponent> Marker;
};
