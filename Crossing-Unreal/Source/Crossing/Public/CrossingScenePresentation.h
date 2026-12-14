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
 UPROPERTY(EditAnywhere) TObjectPtr<USoundBase> Ambience;
 UPROPERTY(EditAnywhere,meta=(ClampMin="0",ClampMax="1")) float DialogueVolume=1.f;
 UPROPERTY(EditAnywhere,meta=(ClampMin="0",ClampMax="1")) float MusicVolume=.55f;
 UPROPERTY(EditAnywhere,meta=(ClampMin="0",ClampMax="1")) float AmbienceVolume=.35f;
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
 UFUNCTION(BlueprintCallable) void SetMasterVolume(float Volume);
 UFUNCTION(BlueprintPure) bool IsSequencePlaying() const;

private:
 UPROPERTY() TObjectPtr<ULevelSequencePlayer> Player;
 UPROPERTY() TObjectPtr<ALevelSequenceActor> SequenceActor;
 UPROPERTY() TObjectPtr<UAudioComponent> Voice;
 UPROPERTY() TObjectPtr<UAudioComponent> Music;
 UPROPERTY() TObjectPtr<UAudioComponent> Ambience;
 UPROPERTY() TObjectPtr<USoundBase> CurrentAmbience;
 float MasterVolume=1.f;
 float VoiceGain=1.f;
 float MusicGain=.55f;
 float AmbienceGain=.35f;
 void RefreshVolume();
 UFUNCTION() void SequenceFinished();
 UPROPERTY() TObjectPtr<USoundBase> CurrentMusic;
 UFUNCTION() void NodeChanged(FName NodeId);
 void StopPresentation();
};
