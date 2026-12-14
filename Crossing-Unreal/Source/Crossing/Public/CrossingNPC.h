#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "MarketStory.h"
#include "CrossingNPC.generated.h"
class USkeletalMeshComponent;
class UStaticMeshComponent;
class UTextRenderComponent;
class UCrossingAppearanceProfile;
UCLASS(Blueprintable)
class CROSSING_API ACrossingNPC : public AActor {
 GENERATED_BODY()
public:
 ACrossingNPC();
 virtual void BeginPlay() override;
 virtual void Tick(float DeltaSeconds) override;
 UPROPERTY(EditAnywhere,BlueprintReadWrite,Category="Crossing|NPC") FName CharacterId;
 UPROPERTY(EditAnywhere,BlueprintReadWrite,Category="Crossing|NPC") TObjectPtr<UCrossingAppearanceProfile> Profile;
 UPROPERTY(VisibleAnywhere,BlueprintReadOnly,Category="Crossing|NPC") TObjectPtr<USkeletalMeshComponent> Body;
 UPROPERTY(VisibleAnywhere,BlueprintReadOnly,Category="Crossing|NPC") EMarketStage MarketStage=EMarketStage::Arrival;
 UFUNCTION(BlueprintCallable,Category="Crossing|NPC") bool ApplyProfile(UCrossingAppearanceProfile* NewProfile);
 UFUNCTION(BlueprintCallable,Category="Crossing|NPC") void ReactToMarket(EMarketStage Stage);
 UFUNCTION(BlueprintImplementableEvent,Category="Crossing|NPC") void OnMarketReaction(EMarketStage Stage);
private:
 UPROPERTY() TObjectPtr<UTextRenderComponent> Nameplate;
 UPROPERTY() TArray<TObjectPtr<UStaticMeshComponent>> ProxyParts;
 float GestureTime=0.f;
};
