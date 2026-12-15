#include "CrossingNarrative.h"
#include "CrossingSaveGame.h"
#include "Kismet/GameplayStatics.h"
namespace {
bool ChoiceAllowed(const FCrossingChoice& C,const FCrossingNarrativeState& S){
 return (C.RequiredFlag.IsNone()||S.Flags.Contains(C.RequiredFlag))
 &&(C.RequiredPower.IsNone()||S.Powers.Contains(C.RequiredPower))
 &&(C.RequiredMeter.IsNone()||S.Meters.FindRef(C.RequiredMeter)>=C.MinimumMeter);
}
void ApplyMeter(FCrossingNarrativeState& S,FName Meter,int32 Delta){
 if(Meter.IsNone())return;
 int32& Value=S.Meters.FindOrAdd(Meter);
 Value=static_cast<int32>(FMath::Clamp<int64>(static_cast<int64>(Value)+Delta,-1000,1000));
}
void EnterNode(FCrossingNarrativeState& S,const FCrossingNode& N){
 S.Node=N.Id;
 if(!N.Dimension.IsNone()&&N.Dimension!=S.CurrentDimension){
  if(!S.CurrentDimension.IsNone())++S.WorldTransitions;
  S.CurrentDimension=N.Dimension;S.DimensionHistory.Add(N.Dimension);
  for(int32 I=0;I<S.DeferredEffects.Num();){
   const auto E=S.DeferredEffects[I];
   if(E.DueTransition<=S.WorldTransitions){ApplyMeter(S,E.Meter,E.Delta);S.DeferredEffects.RemoveAt(I);}
   else ++I;
  }
 }
 if(!N.ArrivalPower.IsNone())S.Powers.Add(N.ArrivalPower);
}
bool ApplyChoice(FCrossingNarrativeState& S,const FCrossingChoice& C,const UCrossingStoryAsset* A){
 const auto* Next=A?A->FindNode(C.NextNode):nullptr;
 if(!Next||!ChoiceAllowed(C,S)||S.History.Num()>=4096)return false;
 if(!C.Relationship.IsNone()){
  int32& Value=S.Relationships.FindOrAdd(C.Relationship);
  Value=static_cast<int32>(FMath::Clamp<int64>(static_cast<int64>(Value)+C.RelationshipDelta,-100,100));
 }
 if(!C.GrantedFlag.IsNone())S.Flags.Add(C.GrantedFlag);
 if(!C.GrantedPower.IsNone())S.Powers.Add(C.GrantedPower);
 if(!C.EffectMeter.IsNone()){
  if(C.DelayWorldChanges>0){FCrossingDeferredEffect E;E.Meter=C.EffectMeter;E.Delta=C.EffectDelta;E.DueTransition=S.WorldTransitions+C.DelayWorldChanges;S.DeferredEffects.Add(E);}
  else ApplyMeter(S,C.EffectMeter,C.EffectDelta);
 }
 S.History.Add(C.Id);EnterNode(S,*Next);return true;
}
}

const FCrossingNode* UCrossingStoryAsset::FindNode(FName Id)const{
 return Nodes.FindByPredicate([Id](const FCrossingNode& N){return N.Id==Id;});
}
bool UCrossingStoryAsset::Validate(FString& Error)const{
 TSet<FName> Ids;
 for(const auto& N:Nodes){
 if(N.Id.IsNone()||Ids.Contains(N.Id)){Error=TEXT("Duplicate or empty node id");return false;}
 Ids.Add(N.Id);
 }
 if(!Ids.Contains(StartNode)){Error=TEXT("Missing start node");return false;}
 for(const auto& N:Nodes){
 TSet<FName> Choices;
 for(const auto& C:N.Choices){
 if(C.Id.IsNone()||Choices.Contains(C.Id)||!Ids.Contains(C.NextNode)||C.DelayWorldChanges<0||C.DelayWorldChanges>100||(C.DelayWorldChanges>0&&C.EffectMeter.IsNone())){Error=TEXT("Invalid choice, destination or delayed effect");return false;}
 Choices.Add(C.Id);
 }
 }
 Error.Reset();return true;
}
bool UCrossingNarrative::Start(UCrossingStoryAsset* InStory){
 FString Error;if(!InStory||!InStory->Validate(Error))return false;
 Story=InStory;State=FCrossingNarrativeState();EnterNode(State,*Story->FindNode(Story->StartNode));OnNodeChanged.Broadcast(State.Node);return true;
}
FCrossingNode UCrossingNarrative::GetCurrentNode()const{
 if(Story)if(const auto* N=Story->FindNode(State.Node))return *N;
 return FCrossingNode();
}
TArray<FCrossingChoice> UCrossingNarrative::GetChoices()const{
 TArray<FCrossingChoice> Result;
 for(const auto& C:GetCurrentNode().Choices)if(ChoiceAllowed(C,State))Result.Add(C);
 return Result;
}
bool UCrossingNarrative::Choose(FName Choice){
 for(const auto& C:GetChoices()){
  if(C.Id==Choice&&ApplyChoice(State,C,Story)){OnNodeChanged.Broadcast(State.Node);return true;}
 }
 return false;
}
bool UCrossingNarrative::SaveProgress(const FString& Slot){
 if(!Story||Slot.IsEmpty())return false;
 auto* Save=Cast<UCrossingSaveGame>(UGameplayStatics::CreateSaveGameObject(UCrossingSaveGame::StaticClass()));
 if(!Save)return false;Save->StoryPath=Story->GetPathName();Save->StableStoryId=Story->StableStoryId;Save->State=State;
 return UGameplayStatics::SaveGameToSlot(Save,Slot,0);
}
bool UCrossingNarrative::LoadProgress(UCrossingStoryAsset* InStory,const FString& Slot){
 FString Error;if(!InStory||Slot.IsEmpty()||!InStory->Validate(Error))return false;
 auto* Save=Cast<UCrossingSaveGame>(UGameplayStatics::LoadGameFromSlot(Slot,0));
 if(!Save||(Save->Version!=1&&Save->Version!=2)||!InStory->FindNode(Save->State.Node)||Save->State.History.Num()>4096)return false;
 const bool bLegacy=Save->Version==1&&InStory->StableStoryId==TEXT("CrossingMainStoryV1")&&Save->StoryPath.EndsWith(TEXT(".BuiltInChapterGraph"));
 const bool bStable=Save->Version==2&&!InStory->StableStoryId.IsNone()&&Save->StableStoryId==InStory->StableStoryId;
 const bool bPath=Save->StoryPath==InStory->GetPathName()&&(Save->Version==1||InStory->StableStoryId.IsNone());
 if(!bLegacy&&!bStable&&!bPath)return false;
 // Replay history into a temporary state before accepting a save.
 FCrossingNarrativeState Replayed;EnterNode(Replayed,*InStory->FindNode(InStory->StartNode));
 for(const FName Id:Save->State.History){
 const auto* Node=InStory->FindNode(Replayed.Node);
 if(!Node)return false;
 const auto* Choice=Node->Choices.FindByPredicate([&](const FCrossingChoice& C){return C.Id==Id&&ChoiceAllowed(C,Replayed);});
 if(!Choice||!ApplyChoice(Replayed,*Choice,InStory))return false;
 }
 if(Replayed.Node!=Save->State.Node)return false;
 Story=InStory;State=MoveTemp(Replayed);OnNodeChanged.Broadcast(State.Node);return true;
}

TArray<FCrossingNode> UCrossingNarrative::GetVisitedNodes()const{
 TArray<FCrossingNode> Result;
 if(!Story)return Result;
 const FCrossingNode* Node=Story->FindNode(Story->StartNode);
 if(!Node)return Result;
 Result.Add(*Node);
 for(const FName Id:State.History){
  const auto* Choice=Node->Choices.FindByPredicate([Id](const FCrossingChoice& C){return C.Id==Id;});
  if(!Choice)break;
  Node=Story->FindNode(Choice->NextNode);if(!Node)break;
  Result.Add(*Node);
 }
 return Result;
}
FName UCrossingNarrative::GetLastScene()const{
 const auto Nodes=GetVisitedNodes();
 for(int32 I=Nodes.Num()-1;I>=0;--I)if(!Nodes[I].Scene.IsNone())return Nodes[I].Scene;
 return NAME_None;
}
