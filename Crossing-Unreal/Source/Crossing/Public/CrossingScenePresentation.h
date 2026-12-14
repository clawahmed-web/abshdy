#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "CrossingScenePresentation.generated.h"
class ULevelSequence;
class ULevelSequencePlayer;
class ALevelSequenceActor;
class USoundBase;
class UAudioComponent;
USTRUCT(BlueprintType)
struct FCrossingPresentationEntry {
 GENERATED_BODY()
 UPROPERTY(EditAnywhere) FName NodeId;
 UPROPERTY(EditAnywhere) TObjectPtr<ULevelSequence> Sequence;
 UPROPERTY(EditAnywhere) TObjectPtr<USoundBase> Dialogue;
 UPROPERTY(EditAnywhere) TObjectPtr<USoundBase> Music;
};
UCLASS(Blueprintable)
class CROSSING_API ACrossingScenePresentation:public AActor {
 GENERATED_BODY()
public:
 ACrossingScenePresentation();
 virtual void BeginPlay() override;
 virtual void EndPlay(const EEndPlayReason::Type Reason) override;
 UPROPERTY(EditInstanceOnly,Category="Presentation") TArray<FCrossingPresentationEntry> Entries;
 UFUNCTION(BlueprintCallable) void SkipSequence();
private:
 UPROPERTY() TObjectPtr<ULevelSequencePlayer> Player;
 UPROPERTY() TObjectPtr<ALevelSequenceActor> SequenceActor;
 UPROPERTY() TObjectPtr<UAudioComponent> Voice;
 UPROPERTY() TObjectPtr<UAudioComponent> Music;
 UPROPERTY() TObjectPtr<USoundBase> CurrentMusic;
 UFUNCTION() void NodeChanged(FName NodeId);
 void StopPresentation();
};
