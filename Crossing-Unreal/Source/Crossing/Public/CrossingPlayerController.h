#pragma once
#include "CoreMinimal.h"
#include "GameFramework/PlayerController.h"
#include "CrossingPlayerController.generated.h"
UCLASS()
class CROSSING_API ACrossingPlayerController : public APlayerController {
 GENERATED_BODY()
public:
 ACrossingPlayerController();
 virtual void PlayerTick(float DeltaTime) override;
 virtual void SetupInputComponent() override;
 UFUNCTION(BlueprintPure,Category="Crossing|UI") bool IsLargeText() const {return bLargeText;}
 UFUNCTION(BlueprintCallable,Category="Crossing|UI") void ToggleLargeText();
 UFUNCTION(BlueprintCallable,Category="Crossing|Settings") void CyclePerformancePreset();
 UFUNCTION(BlueprintPure,Category="Crossing|Settings") int32 GetPerformancePreset() const {return PerformancePreset;}
 UFUNCTION(BlueprintCallable,Category="Crossing|Presentation") void SkipCinematic();
 UFUNCTION(BlueprintCallable,Category="Crossing|Settings") void ToggleAudio();
 UFUNCTION(BlueprintPure,Category="Crossing|Settings") bool IsAudioMuted()const{return bAudioMuted;}
 UFUNCTION(BlueprintCallable,Category="Crossing|UI") void ToggleWorldMap();
 UFUNCTION(BlueprintPure,Category="Crossing|UI") bool IsWorldMapOpen()const{return bWorldMapOpen;}
 UFUNCTION(BlueprintCallable,Category="Crossing|UI") void ToggleJournal();
 UFUNCTION(BlueprintPure,Category="Crossing|UI") bool IsJournalOpen()const{return bJournalOpen;}
 UFUNCTION(BlueprintPure,Category="Crossing|UI") bool IsOverlayOpen()const{return bWorldMapOpen||bJournalOpen;}
private:
 bool bJournalOpen=false;
 bool bWorldMapOpen=false;
 bool bAudioMuted=false;
 bool bLargeText=false;
 bool bChoiceCursor=false;
 int32 PerformancePreset=-1;
};
