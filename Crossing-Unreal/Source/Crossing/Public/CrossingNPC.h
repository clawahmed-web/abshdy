#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Pawn.h"
#include "MarketStory.h"
#include "CrossingNPC.generated.h"
class USkeletalMeshComponent;
class UStaticMeshComponent;
class UTextRenderComponent;
class UCrossingAppearanceProfile;
class UBehaviorTree;
UCLASS(Blueprintable)
class CROSSING_API ACrossingNPC : public APawn {
 GENERATED_BODY()
public:
 ACrossingNPC();
 virtual void BeginPlay() override;
 virtual void EndPlay(const EEndPlayReason::Type Reason) override;
 virtual void Tick(float DeltaSeconds) override;
 UPROPERTY(EditAnywhere,BlueprintReadWrite,Category="Crossing|NPC") bool bEnablePatrol=false;
 UPROPERTY(EditAnywhere,BlueprintReadWrite,Category="Crossing|NPC") TArray<FVector> PatrolOffsets;
 UPROPERTY(EditAnywhere,BlueprintReadWrite,Category="Crossing|NPC",meta=(ClampMin="10",ClampMax="200")) float PatrolSpeed=65.f;
 UPROPERTY(EditAnywhere,BlueprintReadWrite,Category="Crossing|NPC",meta=(ClampMin="0",ClampMax="30")) float DwellSeconds=2.f;
 UFUNCTION(BlueprintCallable) void ConfigurePatrol(const TArray<FVector>& Offsets);
 UFUNCTION(BlueprintPure) float GetPatrolSpeed()const{return ActualSpeed;}
 UPROPERTY(EditAnywhere,BlueprintReadWrite,Category="Crossing|NPC") FName CharacterId;
 UPROPERTY(EditAnywhere,BlueprintReadWrite,Category="Crossing|NPC") TObjectPtr<UCrossingAppearanceProfile> Profile;
 UPROPERTY(VisibleAnywhere,BlueprintReadOnly,Category="Crossing|NPC") TObjectPtr<USkeletalMeshComponent> Body;
 UPROPERTY(VisibleAnywhere,BlueprintReadOnly,Category="Crossing|NPC") EMarketStage MarketStage=EMarketStage::Arrival;
 UFUNCTION(BlueprintCallable,Category="Crossing|NPC") bool ApplyProfile(UCrossingAppearanceProfile* NewProfile);
 UFUNCTION(BlueprintCallable,Category="Crossing|NPC") void ReactToMarket(EMarketStage Stage);
 UFUNCTION(BlueprintImplementableEvent,Category="Crossing|NPC") void OnMarketReaction(EMarketStage Stage);
 UFUNCTION(BlueprintPure,Category="Crossing|NPC") int32 GetCivilianState()const{return CivilianState;}
 UFUNCTION(BlueprintPure,Category="Crossing|NPC") bool IsUsingOpeningNavPath()const{return bUsingNavPath;}
 UFUNCTION(BlueprintCallable,Category="Crossing|NPC") bool HoldOpeningRoutine(float Seconds);
 void ConfigureOpeningBehavior(UBehaviorTree* Tree);
 // Isolated opening mode; legacy market behavior is unchanged.
 void SetOpeningReaction(uint8 Mood,float LateralOffset);
private:
 bool bOpeningReaction=false;
 bool bOpeningPlayerNear=false;
 bool bOwnOpeningController=false;
 bool bUsingNavPath=false;
 bool bOpeningPathBlocked=false;
 int32 CivilianState=0;
 float RoutineHold=0.f;
 float PathRetry=0.f;
 FVector LastRoutineGoal=FVector::ZeroVector;
 TArray<FVector> RoutinePath;
 int32 RoutinePathIndex=0;
 FVector ResolveRoutineWaypoint(const FVector& Before,const FVector& Goal,float DeltaSeconds);
 void ResetRoutinePath();
 uint8 OpeningMood=255;
 float OpeningOffset=0.f;
 void UpdateOpeningReaction(float DeltaSeconds);
 UPROPERTY() TObjectPtr<UTextRenderComponent> Nameplate;
 UPROPERTY() TArray<TObjectPtr<UStaticMeshComponent>> ProxyParts;
 float GestureTime=0.f;
 FVector Home;
 int32 PatrolIndex=0;
 float WaitRemaining=0.f;
 float ActualSpeed=0.f;
 float WalkPhase=0.f;
 void UpdatePatrol(float DeltaSeconds);
};
