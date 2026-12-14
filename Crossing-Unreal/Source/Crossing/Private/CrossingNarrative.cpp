#include "CrossingNarrative.h"
#include "CrossingSaveGame.h"
#include "Kismet/GameplayStatics.h"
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
 if(C.Id.IsNone()||Choices.Contains(C.Id)||!Ids.Contains(C.NextNode)){Error=TEXT("Invalid choice or destination");return false;}
 Choices.Add(C.Id);
 }
 }
 Error.Reset();return true;
}
bool UCrossingNarrative::Start(UCrossingStoryAsset* InStory){
 FString Error;if(!InStory||!InStory->Validate(Error))return false;
 Story=InStory;State=FCrossingNarrativeState();State.Node=Story->StartNode;OnNodeChanged.Broadcast(State.Node);return true;
}
FCrossingNode UCrossingNarrative::GetCurrentNode()const{
 if(Story)if(const auto* N=Story->FindNode(State.Node))return *N;
 return FCrossingNode();
}
TArray<FCrossingChoice> UCrossingNarrative::GetChoices()const{
 TArray<FCrossingChoice> Result;
 for(const auto& C:GetCurrentNode().Choices)if(C.RequiredFlag.IsNone()||State.Flags.Contains(C.RequiredFlag))Result.Add(C);
 return Result;
}
bool UCrossingNarrative::Choose(FName Choice){
 for(const auto& C:GetChoices()){
 if(C.Id!=Choice)continue;
 if(!C.Relationship.IsNone()){
 int32& Value=State.Relationships.FindOrAdd(C.Relationship);
 Value=static_cast<int32>(FMath::Clamp<int64>(static_cast<int64>(Value)+C.RelationshipDelta,-100,100));
 }
 if(!C.GrantedFlag.IsNone())State.Flags.Add(C.GrantedFlag);
 State.History.Add(Choice);State.Node=C.NextNode;OnNodeChanged.Broadcast(State.Node);return true;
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
 FCrossingNarrativeState Replayed;Replayed.Node=InStory->StartNode;
 for(const FName Id:Save->State.History){
 const auto* Node=InStory->FindNode(Replayed.Node);
 if(!Node)return false;
 const auto* Choice=Node->Choices.FindByPredicate([&](const FCrossingChoice& C){return C.Id==Id&&(C.RequiredFlag.IsNone()||Replayed.Flags.Contains(C.RequiredFlag));});
 if(!Choice)return false;
 if(!Choice->Relationship.IsNone()){
 int32& V=Replayed.Relationships.FindOrAdd(Choice->Relationship);
 V=static_cast<int32>(FMath::Clamp<int64>(static_cast<int64>(V)+Choice->RelationshipDelta,-100,100));
 }
 if(!Choice->GrantedFlag.IsNone())Replayed.Flags.Add(Choice->GrantedFlag);
 Replayed.History.Add(Id);Replayed.Node=Choice->NextNode;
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
