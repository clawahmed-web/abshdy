#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "MarketStory.h"
#include "MarketEncounter.generated.h"
class USphereComponent;
class ACrossingCharacter;
UCLASS(Blueprintable)
class CROSSING_API AMarketEncounter : public AActor {
 GENERATED_BODY()
public:
 AMarketEncounter();
 virtual void BeginPlay() override;
 virtual void EndPlay(const EEndPlayReason::Type Reason) override;
 UFUNCTION(BlueprintCallable,Category="Crossing|Market") bool TryObserve(ACrossingCharacter* Player);
 UPROPERTY(VisibleAnywhere,BlueprintReadOnly,Category="Crossing|Market") TObjectPtr<USphereComponent> EncounterZone;
 UPROPERTY(EditInstanceOnly,BlueprintReadOnly,Category="Crossing|Market") TObjectPtr<AActor> Yemen;
 UPROPERTY(EditInstanceOnly,BlueprintReadOnly,Category="Crossing|Market") TObjectPtr<AActor> Aseel;
 UPROPERTY(EditInstanceOnly,BlueprintReadOnly,Category="Crossing|Market") TObjectPtr<AActor> Merchant;
 UFUNCTION(BlueprintCallable,Category="Crossing|Market") void SetParticipants(AActor* InYemen,AActor* InAseel,AActor* InMerchant);
 UFUNCTION(BlueprintImplementableEvent,Category="Crossing|Market") void OnEncounterStage(EMarketStage Stage);
private:
 UFUNCTION() void HandleStage(EMarketStage Stage);
};
