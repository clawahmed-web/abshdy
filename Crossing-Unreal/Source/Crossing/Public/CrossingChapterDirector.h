#pragma once
#include "CoreMinimal.h"
#include "Subsystems/GameInstanceSubsystem.h"
#include "MarketStory.h"
#include "CrossingChapterDirector.generated.h"
class UCrossingNarrative;
class UCrossingStoryAsset;
UCLASS()
class CROSSING_API UCrossingChapterDirector:public UGameInstanceSubsystem{
 GENERATED_BODY()
public:
 virtual void Initialize(FSubsystemCollectionBase& Collection) override;
 virtual void Deinitialize() override;
 UFUNCTION(BlueprintCallable) bool ChooseIndex(int32 Index);
 UFUNCTION(BlueprintCallable) bool RestartChapters();
 UFUNCTION(BlueprintCallable) bool SaveChapters(const FString& Slot);
 UFUNCTION(BlueprintCallable) bool LoadChapters(const FString& Slot);
private:
 bool bSynchronizing=false;
 UPROPERTY() TObjectPtr<UCrossingNarrative> Narrative;
 UPROPERTY() TObjectPtr<UMarketStory> Market;
 UPROPERTY() TObjectPtr<UCrossingStoryAsset> ChapterAsset;
 UFUNCTION() void MarketChanged(EMarketStage Stage);
};
