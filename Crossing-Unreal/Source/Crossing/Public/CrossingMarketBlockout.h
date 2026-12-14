#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "CrossingMarketBlockout.generated.h"
class UStaticMesh;
class USceneComponent;
class UMaterialInterface;
class UMaterialInstanceDynamic;
class AMarketEncounter;
class ACrossingNPC;
class ACrossingSceneAnchor;
class ACrossingSceneRouter;
// Runtime-only greybox used when a map has no authored encounter.
UCLASS(NotBlueprintable)
class CROSSING_API ACrossingMarketBlockout : public AActor {
 GENERATED_BODY()
public:
 ACrossingMarketBlockout();
 virtual void BeginPlay() override;
 UFUNCTION(BlueprintCallable,Category="Crossing|Preview") bool VisitPreviewLocation(FName SceneId);
 UFUNCTION(BlueprintPure,Category="Crossing|Preview") FName GetPreviewLocation()const{return PreviewLocation;}
private:
 UPROPERTY() TArray<TObjectPtr<USceneComponent>> PreviewComponents;
 FName PreviewLocation;
 bool bBuildingPreview=false;
 bool bPreviewSecondCell=false;
 void ClearPreviewLocation();
 UPROPERTY() TObjectPtr<UStaticMesh> Cube;
 UPROPERTY() TObjectPtr<UStaticMesh> Sphere;
 UPROPERTY() TObjectPtr<UMaterialInterface> BaseMaterial;
 UPROPERTY() TMap<FName,TObjectPtr<UMaterialInstanceDynamic>> Palette;
 UMaterialInstanceDynamic* GetSurface(FName Surface);
 void EnsureLighting();
 void FurnishSet(FName Id,const FVector& Origin);
 UPROPERTY() TObjectPtr<AMarketEncounter> Encounter;
 void Piece(const FVector& Position,const FVector& Size,UStaticMesh* Mesh,bool bSolid,FName Surface=NAME_None,FRotator Rotation=FRotator::ZeroRotator);
 void Sign(const FVector& Position,const FString& Label,float Size);
 void Anchor(FName Id,const FVector& Position);
 void BuildStoryLocations();
 void Inspectable(const FVector& Position,FName Scene,const FText& Label,const FText& Description);
 ACrossingNPC* Person(const FVector& Position,const FString& Label);
};
