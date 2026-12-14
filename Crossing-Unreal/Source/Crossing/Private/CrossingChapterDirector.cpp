#include "CrossingChapterDirector.h"
#include "CrossingNarrative.h"
#include "Subsystems/SubsystemCollection.h"
static UCrossingStoryAsset* MakeChapterAsset(UObject* Outer){
 auto* A=NewObject<UCrossingStoryAsset>(Outer,TEXT("BuiltInChapterGraph"));
 A->StartNode=TEXT("arrival");
 A->StableStoryId=TEXT("CrossingMainStoryV1");
 { FCrossingNode N; N.Id=TEXT("arrival"); N.Speaker=TEXT("Khaled"); N.Line=NSLOCTEXT("CrossingStory","arrival","The city stands beyond the gate. I have come too far to turn back."); N.Chapter=1; N.Scene=TEXT("CityGate"); N.bEnding=false;
  { FCrossingChoice C; C.Id=TEXT("enter"); C.Label=NSLOCTEXT("CrossingChoice","enter","Enter the city"); C.NextNode=TEXT("market");  C.GrantedFlag=TEXT("enter"); N.Choices.Add(C); }
 A->Nodes.Add(N); }
 { FCrossingNode N; N.Id=TEXT("market"); N.Speaker=TEXT("Khaled"); N.Line=NSLOCTEXT("CrossingStory","market","A quarrel breaks out among the stalls. Should I step in or keep walking?"); N.Chapter=1; N.Scene=TEXT("Market"); N.bEnding=false;
  { FCrossingChoice C; C.Id=TEXT("intervene"); C.Label=NSLOCTEXT("CrossingChoice","intervene","Intervene"); C.NextNode=TEXT("yemen"); C.Relationship=TEXT("Yemen"); C.RelationshipDelta=10; C.GrantedFlag=TEXT("intervene"); N.Choices.Add(C); }
  { FCrossingChoice C; C.Id=TEXT("leave"); C.Label=NSLOCTEXT("CrossingChoice","leave","Walk away"); C.NextNode=TEXT("aseel"); C.Relationship=TEXT("Aseel"); C.RelationshipDelta=10; C.GrantedFlag=TEXT("leave"); N.Choices.Add(C); }
 A->Nodes.Add(N); }
 { FCrossingNode N; N.Id=TEXT("yemen"); N.Speaker=TEXT("Yemen"); N.Line=NSLOCTEXT("CrossingStory","yemen","You chose to help. The council knows more than it admits."); N.Chapter=2; N.Scene=TEXT("Square"); N.bEnding=false;
  { FCrossingChoice C; C.Id=TEXT("trust_yemen"); C.Label=NSLOCTEXT("CrossingChoice","trust_yemen","Trust Yemen"); C.NextNode=TEXT("council"); C.Relationship=TEXT("Yemen"); C.RelationshipDelta=20; C.GrantedFlag=TEXT("trust_yemen"); N.Choices.Add(C); }
  { FCrossingChoice C; C.Id=TEXT("investigate"); C.Label=NSLOCTEXT("CrossingChoice","investigate","Investigate alone"); C.NextNode=TEXT("oldhouse");  C.GrantedFlag=TEXT("investigate"); N.Choices.Add(C); }
 A->Nodes.Add(N); }
 { FCrossingNode N; N.Id=TEXT("aseel"); N.Speaker=TEXT("Aseel"); N.Line=NSLOCTEXT("CrossingStory","aseel","You stayed out of the quarrel. Come, there is something you should see."); N.Chapter=2; N.Scene=TEXT("OldHouse"); N.bEnding=false;
  { FCrossingChoice C; C.Id=TEXT("trust_aseel"); C.Label=NSLOCTEXT("CrossingChoice","trust_aseel","Trust Aseel"); C.NextNode=TEXT("oldhouse"); C.Relationship=TEXT("Aseel"); C.RelationshipDelta=20; C.GrantedFlag=TEXT("trust_aseel"); N.Choices.Add(C); }
  { FCrossingChoice C; C.Id=TEXT("ask_council"); C.Label=NSLOCTEXT("CrossingChoice","ask_council","Ask the council"); C.NextNode=TEXT("council");  C.GrantedFlag=TEXT("ask_council"); N.Choices.Add(C); }
 A->Nodes.Add(N); }
 { FCrossingNode N; N.Id=TEXT("council"); N.Speaker=TEXT("Council"); N.Line=NSLOCTEXT("CrossingStory","council","The gate is unstable. We can seek a treaty, or find the missing key."); N.Chapter=3; N.Scene=TEXT("Council"); N.bEnding=false;
  { FCrossingChoice C; C.Id=TEXT("seek_treaty"); C.Label=NSLOCTEXT("CrossingChoice","seek_treaty","Seek a treaty"); C.NextNode=TEXT("gate");  C.GrantedFlag=TEXT("seek_treaty"); N.Choices.Add(C); }
  { FCrossingChoice C; C.Id=TEXT("seek_key"); C.Label=NSLOCTEXT("CrossingChoice","seek_key","Seek the key"); C.NextNode=TEXT("cave");  C.GrantedFlag=TEXT("seek_key"); N.Choices.Add(C); }
 A->Nodes.Add(N); }
 { FCrossingNode N; N.Id=TEXT("oldhouse"); N.Speaker=TEXT("Khaled"); N.Line=NSLOCTEXT("CrossingStory","oldhouse","The old house hides a clue to the gate. The city must be warned."); N.Chapter=3; N.Scene=TEXT("OldHouse"); N.bEnding=false;
  { FCrossingChoice C; C.Id=TEXT("follow_clue"); C.Label=NSLOCTEXT("CrossingChoice","follow_clue","Follow the clue"); C.NextNode=TEXT("cave");  C.GrantedFlag=TEXT("follow_clue"); N.Choices.Add(C); }
  { FCrossingChoice C; C.Id=TEXT("warn_city"); C.Label=NSLOCTEXT("CrossingChoice","warn_city","Warn the city"); C.NextNode=TEXT("gate");  C.GrantedFlag=TEXT("warn_city"); N.Choices.Add(C); }
 A->Nodes.Add(N); }
 { FCrossingNode N; N.Id=TEXT("gate"); N.Speaker=TEXT("Khaled"); N.Line=NSLOCTEXT("CrossingStory","gate","The city waits for my decision. Unite the worlds, stay as guardian, or leave."); N.Chapter=4; N.Scene=TEXT("CityGate"); N.bEnding=false;
  { FCrossingChoice C; C.Id=TEXT("unite"); C.Label=NSLOCTEXT("CrossingChoice","unite","Unite the worlds"); C.NextNode=TEXT("unity");  C.GrantedFlag=TEXT("unite"); N.Choices.Add(C); }
  { FCrossingChoice C; C.Id=TEXT("protect_city"); C.Label=NSLOCTEXT("CrossingChoice","protect_city","Protect the city"); C.NextNode=TEXT("guardian");  C.GrantedFlag=TEXT("protect_city"); N.Choices.Add(C); }
  { FCrossingChoice C; C.Id=TEXT("depart"); C.Label=NSLOCTEXT("CrossingChoice","depart","Depart"); C.NextNode=TEXT("exile");  C.GrantedFlag=TEXT("depart"); N.Choices.Add(C); }
 A->Nodes.Add(N); }
 { FCrossingNode N; N.Id=TEXT("cave"); N.Speaker=TEXT("Khaled"); N.Line=NSLOCTEXT("CrossingStory","cave","The key answers to the gate. Its fate is in my hands."); N.Chapter=4; N.Scene=TEXT("Cave"); N.bEnding=false;
  { FCrossingChoice C; C.Id=TEXT("seal"); C.Label=NSLOCTEXT("CrossingChoice","seal","Seal the gate"); C.NextNode=TEXT("seal");  C.GrantedFlag=TEXT("seal"); N.Choices.Add(C); }
  { FCrossingChoice C; C.Id=TEXT("open"); C.Label=NSLOCTEXT("CrossingChoice","open","Open the gate"); C.NextNode=TEXT("crossing");  C.GrantedFlag=TEXT("open"); N.Choices.Add(C); }
  { FCrossingChoice C; C.Id=TEXT("return"); C.Label=NSLOCTEXT("CrossingChoice","return","Return to guard the city"); C.NextNode=TEXT("guardian");  C.GrantedFlag=TEXT("return"); N.Choices.Add(C); }
 A->Nodes.Add(N); }
 { FCrossingNode N; N.Id=TEXT("unity"); N.Speaker=TEXT("Ending"); N.Line=NSLOCTEXT("CrossingStory","unity","The worlds are united. A new age begins."); N.Chapter=4; N.Scene=TEXT(""); N.bEnding=true;

 A->Nodes.Add(N); }
 { FCrossingNode N; N.Id=TEXT("guardian"); N.Speaker=TEXT("Ending"); N.Line=NSLOCTEXT("CrossingStory","guardian","Khaled stays to guard the city and its secrets."); N.Chapter=4; N.Scene=TEXT(""); N.bEnding=true;

 A->Nodes.Add(N); }
 { FCrossingNode N; N.Id=TEXT("exile"); N.Speaker=TEXT("Ending"); N.Line=NSLOCTEXT("CrossingStory","exile","Khaled departs, leaving the city to its own fate."); N.Chapter=4; N.Scene=TEXT(""); N.bEnding=true;

 A->Nodes.Add(N); }
 { FCrossingNode N; N.Id=TEXT("seal"); N.Speaker=TEXT("Ending"); N.Line=NSLOCTEXT("CrossingStory","seal","The gate closes. The worlds remain apart."); N.Chapter=4; N.Scene=TEXT(""); N.bEnding=true;

 A->Nodes.Add(N); }
 { FCrossingNode N; N.Id=TEXT("crossing"); N.Speaker=TEXT("Ending"); N.Line=NSLOCTEXT("CrossingStory","crossing","Khaled steps into the unknown."); N.Chapter=4; N.Scene=TEXT(""); N.bEnding=true;

 A->Nodes.Add(N); }
 return A;
}
void UCrossingChapterDirector::Initialize(FSubsystemCollectionBase& Collection){
 Super::Initialize(Collection);
 Narrative=Collection.InitializeDependency<UCrossingNarrative>();
 Market=Collection.InitializeDependency<UMarketStory>();
 ChapterAsset=MakeChapterAsset(this);
 if(Narrative)Narrative->Start(ChapterAsset);
 if(Market)Market->OnStageChanged.AddDynamic(this,&UCrossingChapterDirector::MarketChanged);
}
void UCrossingChapterDirector::Deinitialize(){
 if(Market)Market->OnStageChanged.RemoveDynamic(this,&UCrossingChapterDirector::MarketChanged);
 Super::Deinitialize();
}
bool UCrossingChapterDirector::RestartChapters(){
 if(!Narrative||!Market||!ChapterAsset)return false;
 TGuardValue<bool> Guard(bSynchronizing,true);
 Market->RestartStory();
 return Narrative->Start(ChapterAsset);
}
void UCrossingChapterDirector::MarketChanged(EMarketStage Stage){
 if(!Narrative||bSynchronizing)return;
 const FName Node=Narrative->GetState().Node;
 if(Stage==EMarketStage::Arrival){Narrative->Start(ChapterAsset);return;}
 if(Stage==EMarketStage::Decision&&Node==TEXT("arrival"))Narrative->Choose(TEXT("enter"));
 else if(Node==TEXT("market")&&Stage==EMarketStage::MeetYemen)Narrative->Choose(TEXT("intervene"));
 else if(Node==TEXT("market")&&Stage==EMarketStage::MeetAseel)Narrative->Choose(TEXT("leave"));
}
bool UCrossingChapterDirector::ChooseIndex(int32 Index){
 if(!Narrative||!Market)return false;
 const FName Node=Narrative->GetState().Node;
 if(Node==TEXT("arrival"))return false; // physical interaction opens market decision
 if(Node==TEXT("market")){
 if(Index<0||Index>1||Market->GetStage()!=EMarketStage::Decision)return false;
 return Market->ChooseIntervention(Index==0);
 }
 const auto Choices=Narrative->GetChoices();
 return Choices.IsValidIndex(Index)&&Narrative->Choose(Choices[Index].Id);
}

bool UCrossingChapterDirector::SaveChapters(const FString& Slot){
 return Narrative&&Narrative->SaveProgress(Slot);
}
bool UCrossingChapterDirector::LoadChapters(const FString& Slot){
 if(!Narrative||!Market||!ChapterAsset)return false;
 TGuardValue<bool> Guard(bSynchronizing,true);
 if(!Narrative->LoadProgress(ChapterAsset,Slot))return false;
 const auto State=Narrative->GetState();
 EMarketStage Stage=EMarketStage::Arrival;
 if(State.Flags.Contains(TEXT("intervene")))Stage=EMarketStage::MeetYemen;
 else if(State.Flags.Contains(TEXT("leave")))Stage=EMarketStage::MeetAseel;
 else if(State.Node==TEXT("market"))Stage=EMarketStage::Decision;
 Market->RestoreStage(Stage);
 return true;
}
