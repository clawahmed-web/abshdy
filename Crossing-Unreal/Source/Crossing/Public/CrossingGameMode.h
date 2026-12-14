#pragma once
#include "CoreMinimal.h"
#include "GameFramework/GameModeBase.h"
#include "CrossingGameMode.generated.h"
UCLASS(Blueprintable)
class CROSSING_API ACrossingGameMode : public AGameModeBase{
 GENERATED_BODY()
public:
 ACrossingGameMode();
 virtual void RestartPlayer(AController* NewPlayer) override;
 UPROPERTY(EditDefaultsOnly, Category="Crossing|Prototype") bool bBuildMissingMarket = true;
};
