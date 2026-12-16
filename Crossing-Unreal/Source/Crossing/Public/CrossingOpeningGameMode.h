#pragma once
#include "CoreMinimal.h"
#include "GameFramework/GameModeBase.h"
#include "CrossingOpeningSettings.h"
#include "CrossingOpeningNeeds.h"
#include "CrossingOpeningInventory.h"
#include "CrossingOpeningAction.h"
#include "CrossingOpeningMotion.h"
#include "CrossingOpeningEnvironment.h"
#include "CrossingOpeningFrameSample.h"
#include "CrossingOpeningGameMode.generated.h"
class UStaticMesh;
class UMaterialInterface;
class AStaticMeshActor;
class ACrossingNPC;
class ADirectionalLight;
class ASkyLight;
class AExponentialHeightFog;
class UAudioComponent;
class USoundBase;
class UFont;
class ACameraActor;
class APlayerController;
class UTouchInterface;
class UBehaviorTree;
class UCrossingAppearanceProfile;
UENUM(BlueprintType)
enum class ECrossingOpeningStage:uint8{Farm,Canal,Desert,HomeEnd,CityEntry,Arrest,Prison,King,RoyalStatus,Coronation,EscapePending,StayPending};
UCLASS(Blueprintable)
class CROSSING_API ACrossingOpeningGameMode:public AGameModeBase{
 GENERATED_BODY()
public:
 ACrossingOpeningGameMode();
 // Clears only the unique, explicitly opted-in automation save directory.
 static bool ResetOpeningAutomationStorage();
 UPROPERTY(EditDefaultsOnly,Category="Crossing|Civilian AI") TObjectPtr<UBehaviorTree> OpeningCivilianBehavior;
 UPROPERTY(EditDefaultsOnly,Category="Crossing|Art") TMap<FName,TSoftObjectPtr<UMaterialInterface>> OpeningSurfaceOverrides;
 UPROPERTY(EditDefaultsOnly,Category="Crossing|Art") TMap<FName,TSoftObjectPtr<UStaticMesh>> OpeningDecorOverrides;
 UPROPERTY(EditDefaultsOnly,Category="Crossing|Art") TMap<FName,TSoftObjectPtr<UCrossingAppearanceProfile>> OpeningAppearanceOverrides;
 UFUNCTION(BlueprintPure,Category="Crossing|Art") FString GetOpeningArtText()const;
 virtual void RestartPlayer(AController* NewPlayer)override;
 virtual void Tick(float DeltaSeconds)override;
 virtual void EndPlay(const EEndPlayReason::Type EndPlayReason)override;
 UFUNCTION(BlueprintPure) ECrossingOpeningStage GetStage()const{return Stage;}
 UFUNCTION(BlueprintCallable) bool ChooseOpening(int32 Index);
 UFUNCTION(BlueprintPure) bool CanChooseOpening()const;
 UFUNCTION(BlueprintPure) FString GetOpeningChoiceLabel(int32 Index)const;
 UFUNCTION(BlueprintPure) float GetObjectiveDistance()const;
 UFUNCTION(BlueprintPure) bool GetObjectiveMarker(FVector& WorldPosition)const;
 UFUNCTION(BlueprintPure) bool IsOpeningMenu()const{return bOpeningMenu;}
 UFUNCTION(BlueprintPure) bool HasOpeningCheckpoint()const;
 UFUNCTION(BlueprintCallable) bool ContinueOpening();
 UFUNCTION(BlueprintCallable) bool NewOpening();
 const FString& GetOpeningSaveStatus()const{return SaveStatus;}
 UFUNCTION(BlueprintPure) FString GetOptionalDialogueLabel()const;
 UFUNCTION(BlueprintPure) FString GetOpeningMemoryText()const;
 UFUNCTION(BlueprintPure) FString GetOpeningRelationshipText()const;
 UFUNCTION(BlueprintPure) FString GetOpeningQuestText()const;
 UFUNCTION(BlueprintPure) FString GetOpeningEventText()const;
 UFUNCTION(BlueprintCallable) bool ChooseOptionalDialogue();
 UFUNCTION(BlueprintPure) int32 GetOpeningMinute()const{return static_cast<int32>(WorldMinute);}
 UFUNCTION(BlueprintPure) FString GetOpeningClockText()const;
 UFUNCTION(BlueprintPure) FString GetOpeningWeatherText()const;
 UFUNCTION(BlueprintPure) int32 GetOpeningRainStreakCount()const;
 UFUNCTION(BlueprintCallable) void ToggleOpeningWeatherEffects();
 UFUNCTION(BlueprintCallable) void ToggleOpeningAudio();
 UFUNCTION(BlueprintPure) FString GetOpeningAudioText()const;
 UFUNCTION(BlueprintPure) FString GetOpeningSubtitle()const;
 UFUNCTION(BlueprintPure) bool IsOpeningArabic()const{return bOpeningArabic;}
 UFUNCTION(BlueprintCallable) void ToggleOpeningLanguage();
 UFUNCTION(BlueprintCallable) void ReplayOpeningVoice();
 UFUNCTION(BlueprintPure) bool IsOpeningCinematic()const{return CinematicDuration>0.f;}
 UFUNCTION(BlueprintPure) float GetOpeningCinematicProgress()const;
 UFUNCTION(BlueprintCallable) void SkipOpeningCinematic();
 UFUNCTION(BlueprintPure) bool IsOpeningMapOpen()const{return bOpeningMapOpen;}
 UFUNCTION(BlueprintCallable) void ToggleOpeningMap();
 UFUNCTION(BlueprintCallable) void ToggleOpeningHistory();
 UFUNCTION(BlueprintCallable) void ToggleOpeningNeeds();
 UFUNCTION(BlueprintCallable) void ToggleOpeningInventory();
 UFUNCTION(BlueprintPure) bool IsOpeningInventoryOpen()const{return bOpeningMapOpen&&bOpeningInventoryView;}
 UFUNCTION(BlueprintCallable) bool UseOpeningItem(int32 Index);
 UFUNCTION(BlueprintCallable) void OpeningBattleAction(bool bGuard);
 UFUNCTION(BlueprintCallable) bool StartOpeningArena();
 UFUNCTION(BlueprintCallable) bool OpeningArenaAttack();
 UFUNCTION(BlueprintCallable) bool OpeningArenaGuard();
 UFUNCTION(BlueprintCallable) bool OpeningArenaDodge();
 UFUNCTION(BlueprintCallable) bool StartOpeningTraversal();
 UFUNCTION(BlueprintPure) bool IsOpeningTraversing()const{return TraversalSeconds>0.f;}
 UFUNCTION(BlueprintPure) FString GetOpeningActionText()const;
 UFUNCTION(BlueprintPure) int32 GetOpeningMotionState(bool bAirborne,float Vertical,float Speed,bool bSprint,float Landing)const;
 UFUNCTION(BlueprintPure) float GetOpeningTraversalProgress()const{return IsOpeningTraversing()?FMath::Clamp(TraversalElapsed/TraversalSeconds,0.f,1.f):0.f;}
 UFUNCTION(BlueprintPure) FString GetOpeningItemText(int32 Index)const;
 UFUNCTION(BlueprintPure) FString GetOpeningExplorationText()const;
 UFUNCTION(BlueprintCallable) bool InteractOpeningEnvironment();
 UFUNCTION(BlueprintPure) FString GetOpeningInteractionPrompt()const;
 UFUNCTION(BlueprintPure) FString GetOpeningEnvironmentText()const;
 UFUNCTION(BlueprintPure) FString GetOpeningBattleText()const;
 UFUNCTION(BlueprintPure) bool IsOpeningNeedsOpen()const{return bOpeningMapOpen&&bOpeningNeedsView;}
 UFUNCTION(BlueprintCallable) bool DrinkOpeningWater();
 UFUNCTION(BlueprintCallable) bool RestOpening();
 UFUNCTION(BlueprintPure) float GetOpeningNeedRatio(int32 Index)const;
 UFUNCTION(BlueprintPure) FString GetOpeningNeedsText()const;
 UFUNCTION(BlueprintPure) bool IsOpeningHistoryOpen()const{return bOpeningMapOpen&&bOpeningHistoryView;}
 UFUNCTION(BlueprintPure) int32 GetOpeningHistorySelection()const{return HistorySelection;}
 UFUNCTION(BlueprintCallable) bool InspectOpeningHistory(int32 Node);
 UFUNCTION(BlueprintPure) FString GetOpeningHistoryDetail()const;
 UFUNCTION(BlueprintPure) FString GetOpeningHistoryEvidence()const;
 UFUNCTION(BlueprintCallable) bool PinOpeningRegion(int32 Region);
 UFUNCTION(BlueprintPure) int32 GetOpeningPinnedRegion()const{return PinnedRegion;}
 UFUNCTION(BlueprintPure) FString GetOpeningStreamingText()const;
 UFUNCTION(BlueprintCallable) bool ActivateOpeningAbility();
 UFUNCTION(BlueprintCallable) bool StartOpeningChallenge();
 UFUNCTION(BlueprintPure) FString GetOpeningAbilityText()const;
 UFUNCTION(BlueprintPure) FString GetOpeningChallengeText()const;
 UFUNCTION(BlueprintPure) float GetOpeningEnergyRatio()const{return Energy/100.f;}
 UFUNCTION(BlueprintPure) bool IsOpeningAbilityActive()const{return AbilityRemaining>0.f;}
 UFUNCTION(BlueprintPure) bool IsOpeningSettingsOpen()const{return bOpeningSettingsOpen;}
 UFUNCTION(BlueprintCallable) void ToggleOpeningSettings();
 UFUNCTION(BlueprintCallable) void ChangeOpeningPreference(int32 Field,int32 Direction);
 UFUNCTION(BlueprintCallable) void ResetOpeningPreferences();
 UFUNCTION(BlueprintPure) int32 GetOpeningSettingsSelection()const{return SettingsSelection;}
 UFUNCTION(BlueprintPure) FString GetOpeningPreferenceText(int32 Field)const;
 UFUNCTION(BlueprintPure) float GetOpeningLookScale()const{return CrossingOpeningSettings::Look(Preferences);}
 const FString& GetOpeningPreferencesStatus()const{return PreferencesStatus;}
 FVector GetOpeningMapOrigin()const{return Origin;}
 bool GetOpeningWaypoint(FVector& WorldPosition)const;
 UPROPERTY(EditDefaultsOnly,Category="Crossing|Dialogue") TObjectPtr<UFont> ArabicSubtitleFont;
 UPROPERTY(EditDefaultsOnly,Category="Crossing|Opening Audio") TMap<FName,TSoftObjectPtr<USoundBase>> OpeningAudioOverrides;
private:
 CrossingOpeningSettings::Prefs Preferences=CrossingOpeningSettings::Defaults(PLATFORM_ANDROID!=0);
 bool bOpeningSettingsOpen=false;
 int32 SettingsSelection=0;
 FString PreferencesStatus;
 UPROPERTY() TObjectPtr<UTouchInterface> OpeningTouchInterface;
 bool bTouchApplied=false;
 bool bTouchVisible=false;
 void LoadOpeningPreferences();
 void SaveOpeningPreferences();
 void ApplyOpeningPreferences(bool bGraphics,bool bTouch);
 void UpdateOpeningTouchVisibility();
 void CloseOpeningSettings();
 int32 Energy=100;
 uint8 CompletedChallenges=0;
 float AbilityRemaining=0.f;
 float EnergyRegenElapsed=0.f;
 float ChallengeRemaining=0.f;
 FString ChallengeStatus;
 void ResetOpeningActivities();
 void UpdateOpeningActivities(float DeltaSeconds);
 bool CanUseOpeningActivities()const;
 bool bOpeningMapOpen=false;
 bool bOpeningHistoryView=false;
 bool bOpeningNeedsView=false;
 CrossingOpeningNeeds::State Needs;
 CrossingOpeningInventory::State Inventory;
 CrossingOpeningEnvironment::State Environment;
 FString EnvironmentFeedback;
 float EnvironmentFeedbackRemaining=0.f;
 void AddEnvironmentObject(int32 Id,const FVector& Position,const FVector& Size,const FLinearColor& Tint,bool bSolid);
 void RefreshOpeningEnvironment();
 int32 FindOpeningEnvironmentObject()const;
 CrossingOpeningInventory::Battle TrainingBattle;
 CrossingOpeningAction::Arena Arena;
 float OrbDriftTime=0.f;
 float OrbRecoil=0.f;
 float PlayerCast=0.f;
 float PlayerReaction=0.f;
 TWeakObjectPtr<AActor> ArenaTarget;
 float TraversalSeconds=0.f;
 float TraversalElapsed=0.f;
 bool bTraversalClimb=false;
 FVector TraversalStart=FVector::ZeroVector;
 FVector TraversalEnd=FVector::ZeroVector;
 void UpdateOpeningAction(float DeltaSeconds);
 void StopOpeningTraversal();
 void ResetOpeningAction();
 void RefreshOpeningArenaTarget();
 CrossingOpeningInventory::Parkour ParkourProgress;
 bool bTrainingBattle=false;
 bool bOpeningInventoryView=false;
 void UpdateOpeningExploration();
 void ResetOpeningExplorationSession();
 void ApplyOpeningNeedsTransition(ECrossingOpeningStage Next);
 int32 HistorySelection=0;
 int32 PinnedRegion=-1;
 void CloseOpeningMap();
 UPROPERTY() TObjectPtr<ACameraActor> OpeningCinematicCamera;
 TWeakObjectPtr<APlayerController> CinematicController;
 float CinematicElapsed=0.f;
 float CinematicDuration=0.f;
 void BeginOpeningCinematic();
 void UpdateOpeningCinematic(float DeltaSeconds);
 void FinishOpeningCinematic(bool bBlend);
 bool bOpeningAudioEnabled=true;
 bool bOpeningArabic=false;
 int32 LastVoiceLine=-1;
 float VoiceElapsed=0.f;
 float VoiceDuration=0.f;
 UPROPERTY() TObjectPtr<UAudioComponent> OpeningVoice;
 UPROPERTY() TObjectPtr<ACrossingNPC> OpeningVoiceSpeaker;
 void StopOpeningVoice();
 void UpdateOpeningVoice(float DeltaSeconds);
 UPROPERTY() TArray<TObjectPtr<UAudioComponent>> OpeningAudioCurrent;
 UPROPERTY() TArray<TObjectPtr<UAudioComponent>> OpeningAudioOutgoing;
 TArray<FName> OpeningAudioKeys;
 TSet<FName> MissingOpeningAudio;
 void UpdateOpeningAudio();
 void SetOpeningAudioChannel(int32 Channel,FName Key,float Gain);
 double WorldMinute=480.0;
 int32 LastLightingMinute=-1;
 int32 LastWeatherStage=-1;
 bool bOpeningWeatherEffects=true;
 UPROPERTY() TObjectPtr<AExponentialHeightFog> OpeningFog;
 UPROPERTY() TObjectPtr<ADirectionalLight> OpeningSun;
 UPROPERTY() TObjectPtr<ASkyLight> OpeningSky;
 void UpdateOpeningLighting();
 uint8 DialogueMemory=0;
 bool bCheckpointAvailable=false;
 bool bOpeningMenu=true;
 FString SaveStatus;
 void SaveOpening();
 UPROPERTY() TObjectPtr<UStaticMesh> Cube;
 UPROPERTY() TObjectPtr<UStaticMesh> Sphere;
 UPROPERTY() TObjectPtr<UMaterialInterface> Material;
 UPROPERTY() TMap<FName,TObjectPtr<UMaterialInterface>> OpeningSurfaces;
 UPROPERTY() TMap<FName,TObjectPtr<UStaticMesh>> OpeningDecor;
 UPROPERTY() TMap<FName,TObjectPtr<UCrossingAppearanceProfile>> OpeningAppearances;
 void PrepareOpeningArt();
 void DecorateOpeningCell(int32 Cell);
 void AddOpeningDecoration(FName Key,FName Surface,const FVector& Base,const FVector& Size,float Yaw);
 void ApplyOpeningSurface(AStaticMeshActor* Actor,FName Surface,const FVector& Size);
 UPROPERTY() TArray<TObjectPtr<AActor>> Geometry;
 ECrossingOpeningStage Stage=ECrossingOpeningStage::Farm;
 FVector Origin=FVector::ZeroVector;
 bool bBuilt=false;
 int32 LoadedCell=4;
 bool bCellBuildFailed=false;
 CrossingOpeningFrameSample::Window FrameSamples;
 double OpeningTickFPS=0.,OpeningWorstFrameMs=0.,OpeningSlowFramePercent=0.;
 uint64 OpeningProcessRamMB=0;
 bool Build();
 bool BuildCell(int32 Cell);
 void BuildCityInteriors(int32 Cell);
 void DestroyGeometryFrom(int32 Start);
 void Person(const FVector& Pos,FName CharacterRole);
 void Sign(const FVector& Pos,const FText& Label);
 FVector Objective()const;
 bool Advance(ECrossingOpeningStage Next,const FVector& Destination);
 void Piece(const FVector& Pos,const FVector& Size,const FLinearColor& Color,bool bSolid=true,bool bRound=false,FName Surface=NAME_None);
 bool MoveTo(const FVector& Pos,ECrossingOpeningStage TargetStage);
};
