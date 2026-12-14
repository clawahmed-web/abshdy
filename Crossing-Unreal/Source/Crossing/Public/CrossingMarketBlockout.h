#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "CrossingMarketBlockout.generated.h"
class UStaticMesh;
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
private:
 UPROPERTY() TObjectPtr<UStaticMesh> Cube;
 UPROPERTY() TObjectPtr<UStaticMesh> Sphere;
 UPROPERTY() TObjectPtr<AMarketEncounter> Encounter;
 void Piece(const FVector& Position,const FVector& Size,UStaticMesh* Mesh,bool bSolid);
 void Sign(const FVector& Position,const FString& Label,float Size);
 void Anchor(FName Id,const FVector& Position);
 void BuildStoryLocations();
 ACrossingNPC* Person(const FVector& Position,const FString& Label);
};
