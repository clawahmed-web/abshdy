#pragma once
#include "CoreMinimal.h"
#include "Components/ActorComponent.h"
#include "CrossingTimedChoice.generated.h"
DECLARE_DYNAMIC_MULTICAST_DELEGATE_OneParam(FCrossingTimedChoiceResult,bool,bSuccess);
UCLASS(ClassGroup=(Crossing),meta=(BlueprintSpawnableComponent))
class CROSSING_API UCrossingTimedChoice:public UActorComponent{
 GENERATED_BODY()
public:
 UFUNCTION(BlueprintCallable) bool BeginChallenge(float Seconds);
 UFUNCTION(BlueprintCallable) bool Submit();
 UFUNCTION(BlueprintCallable) void Cancel();
 UFUNCTION(BlueprintPure) float Remaining()const;
 UFUNCTION(BlueprintPure) bool IsChallengeRunning()const{return bActive;}
 UPROPERTY(BlueprintAssignable) FCrossingTimedChoiceResult OnResolved;
 virtual void EndPlay(const EEndPlayReason::Type Reason)override;
private:
 FTimerHandle Handle;
 bool bActive=false;
 void Expire();
};
