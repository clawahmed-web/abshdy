#pragma once
#include "CoreMinimal.h"
#include "GameFramework/SaveGame.h"
#include "CrossingNarrative.h"
#include "CrossingSaveGame.generated.h"
UCLASS()
class CROSSING_API UCrossingSaveGame:public USaveGame{
 GENERATED_BODY()
public:
 UPROPERTY(SaveGame) int32 Version=2;
 UPROPERTY(SaveGame) FString StoryPath;
 UPROPERTY(SaveGame) FName StableStoryId;
 UPROPERTY(SaveGame) FCrossingNarrativeState State;
};
