#pragma once
#include "CoreMinimal.h"
#include "Engine/DataAsset.h"
#include "Subsystems/GameInstanceSubsystem.h"
#include "CrossingNarrative.generated.h"
USTRUCT(BlueprintType)
struct FCrossingChoice {
 GENERATED_BODY()
 UPROPERTY(EditAnywhere,BlueprintReadOnly) FName Id;
 UPROPERTY(EditAnywhere,BlueprintReadOnly) FText Label;
 UPROPERTY(EditAnywhere,BlueprintReadOnly) FName NextNode;
 UPROPERTY(EditAnywhere,BlueprintReadOnly) FName Relationship;
 UPROPERTY(EditAnywhere,BlueprintReadOnly) int32 RelationshipDelta=0;
 UPROPERTY(EditAnywhere,BlueprintReadOnly) FName RequiredFlag;
 UPROPERTY(EditAnywhere,BlueprintReadOnly) FName GrantedFlag;
 UPROPERTY(EditAnywhere,BlueprintReadOnly) FName RequiredPower;
 UPROPERTY(EditAnywhere,BlueprintReadOnly) FName GrantedPower;
 UPROPERTY(EditAnywhere,BlueprintReadOnly) FName RequiredMeter;
 UPROPERTY(EditAnywhere,BlueprintReadOnly) int32 MinimumMeter=0;
 UPROPERTY(EditAnywhere,BlueprintReadOnly) FName EffectMeter;
 UPROPERTY(EditAnywhere,BlueprintReadOnly) int32 EffectDelta=0;
 UPROPERTY(EditAnywhere,BlueprintReadOnly,meta=(ClampMin="0",ClampMax="100")) int32 DelayWorldChanges=0;
};
USTRUCT(BlueprintType)
struct FCrossingNode {
 GENERATED_BODY()
 UPROPERTY(EditAnywhere,BlueprintReadOnly) FName Id;
 UPROPERTY(EditAnywhere,BlueprintReadOnly) FName Speaker;
 UPROPERTY(EditAnywhere,BlueprintReadOnly) int32 Chapter=0;
 UPROPERTY(EditAnywhere,BlueprintReadOnly) FName Scene;
 UPROPERTY(EditAnywhere,BlueprintReadOnly) FName Dimension;
 UPROPERTY(EditAnywhere,BlueprintReadOnly) FName ArrivalPower;
 UPROPERTY(EditAnywhere,BlueprintReadOnly) bool bEnding=false;
 UPROPERTY(EditAnywhere,BlueprintReadOnly) FText Line;
 UPROPERTY(EditAnywhere,BlueprintReadOnly) TArray<FCrossingChoice> Choices;
};
UCLASS(BlueprintType)
class CROSSING_API UCrossingStoryAsset:public UDataAsset{
 GENERATED_BODY()
public:
 UPROPERTY(EditAnywhere,BlueprintReadOnly) FName StartNode;
 UPROPERTY(EditAnywhere,BlueprintReadOnly) FName StableStoryId;
 UPROPERTY(EditAnywhere,BlueprintReadOnly) TArray<FCrossingNode> Nodes;
 bool Validate(FString& Error)const;
 const FCrossingNode* FindNode(FName Id)const;
};
USTRUCT(BlueprintType)
struct FCrossingDeferredEffect{
 GENERATED_BODY()
 UPROPERTY(BlueprintReadOnly,SaveGame) FName Meter;
 UPROPERTY(BlueprintReadOnly,SaveGame) int32 Delta=0;
 UPROPERTY(BlueprintReadOnly,SaveGame) int32 DueTransition=0;
};
USTRUCT(BlueprintType)
struct FCrossingNarrativeState{
 GENERATED_BODY()
 UPROPERTY(BlueprintReadOnly,SaveGame) FName Node;
 UPROPERTY(BlueprintReadOnly,SaveGame) TSet<FName> Flags;
 UPROPERTY(BlueprintReadOnly,SaveGame) TMap<FName,int32> Relationships;
 UPROPERTY(BlueprintReadOnly,SaveGame) TArray<FName> History;
 UPROPERTY(BlueprintReadOnly,SaveGame) FName CurrentDimension;
 UPROPERTY(BlueprintReadOnly,SaveGame) TArray<FName> DimensionHistory;
 UPROPERTY(BlueprintReadOnly,SaveGame) int32 WorldTransitions=0;
 UPROPERTY(BlueprintReadOnly,SaveGame) TSet<FName> Powers;
 UPROPERTY(BlueprintReadOnly,SaveGame) TMap<FName,int32> Meters;
 UPROPERTY(BlueprintReadOnly,SaveGame) TArray<FCrossingDeferredEffect> DeferredEffects;
};
DECLARE_DYNAMIC_MULTICAST_DELEGATE_OneParam(FCrossingNodeChanged,FName,Node);
UCLASS()
class CROSSING_API UCrossingNarrative:public UGameInstanceSubsystem{
 GENERATED_BODY()
public:
 UFUNCTION(BlueprintCallable) bool Start(UCrossingStoryAsset* InStory);
 UFUNCTION(BlueprintCallable) bool Choose(FName Choice);
 UFUNCTION(BlueprintPure) TArray<FCrossingChoice> GetChoices()const;
 UFUNCTION(BlueprintPure) FCrossingNode GetCurrentNode()const;
 UFUNCTION(BlueprintPure) FCrossingNarrativeState GetState()const{return State;}
 UFUNCTION(BlueprintPure) TArray<FCrossingNode> GetVisitedNodes()const;
 UFUNCTION(BlueprintPure) FName GetLastScene()const;
 UFUNCTION(BlueprintCallable) bool SaveProgress(const FString& Slot);
 UFUNCTION(BlueprintCallable) bool LoadProgress(UCrossingStoryAsset* InStory,const FString& Slot);
 UPROPERTY(BlueprintAssignable) FCrossingNodeChanged OnNodeChanged;
private:
 UPROPERTY() TObjectPtr<UCrossingStoryAsset> Story;
 UPROPERTY() FCrossingNarrativeState State;
};
