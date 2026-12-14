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
 if(!Save)return false;Save->StoryPath=Story->GetPathName();Save->State=State;
 return UGameplayStatics::SaveGameToSlot(Save,Slot,0);
}
bool UCrossingNarrative::LoadProgress(UCrossingStoryAsset* InStory,const FString& Slot){
 FString Error;if(!InStory||Slot.IsEmpty()||!InStory->Validate(Error))return false;
 auto* Save=Cast<UCrossingSaveGame>(UGameplayStatics::LoadGameFromSlot(Slot,0));
 if(!Save||Save->Version!=1||Save->StoryPath!=InStory->GetPathName()||!InStory->FindNode(Save->State.Node))return false;
 Story=InStory;State=Save->State;OnNodeChanged.Broadcast(State.Node);return true;
}
