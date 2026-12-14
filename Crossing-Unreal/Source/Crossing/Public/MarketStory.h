#pragma once
#include "CoreMinimal.h"
#include "Subsystems/GameInstanceSubsystem.h"
#include "MarketStory.generated.h"

UENUM(BlueprintType)
enum class EMarketStage : uint8 { Arrival, Decision, MeetYemen, MeetAseel };

DECLARE_DYNAMIC_MULTICAST_DELEGATE_OneParam(FMarketStageChanged, EMarketStage, Stage);

UCLASS()
class CROSSING_API UMarketStory : public UGameInstanceSubsystem {
    GENERATED_BODY()
public:
    UFUNCTION(BlueprintPure, Category="Crossing|Story")
    EMarketStage GetStage() const { return Stage; }
    UFUNCTION(BlueprintCallable, Category="Crossing|Story")
    bool ObserveQuarrel();
    UFUNCTION(BlueprintCallable, Category="Crossing|Story")
    bool ChooseIntervention(bool bIntervene);
    UFUNCTION(BlueprintCallable, Category="Crossing|Story")
    void RestartStory();
    UPROPERTY(BlueprintAssignable, Category="Crossing|Story")
    FMarketStageChanged OnStageChanged;
 void RestoreStage(EMarketStage Next){SetStage(Next);}
private:
    EMarketStage Stage = EMarketStage::Arrival;
    void SetStage(EMarketStage Next);
};
