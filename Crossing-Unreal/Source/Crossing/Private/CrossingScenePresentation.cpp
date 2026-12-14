#include "CrossingScenePresentation.h"
#include "CrossingNarrative.h"
#include "Components/SceneComponent.h"
#include "Components/AudioComponent.h"
#include "Sound/SoundBase.h"
#include "LevelSequence.h"
#include "LevelSequenceActor.h"
#include "LevelSequencePlayer.h"
#include "Engine/GameInstance.h"
ACrossingScenePresentation::ACrossingScenePresentation(){
 RootComponent=CreateDefaultSubobject<USceneComponent>(TEXT("Root"));
 Voice=CreateDefaultSubobject<UAudioComponent>(TEXT("Voice"));
 Voice->SetupAttachment(RootComponent);Voice->bAutoActivate=false;Voice->bAllowSpatialization=false;
 Music=CreateDefaultSubobject<UAudioComponent>(TEXT("Music"));
 Music->SetupAttachment(RootComponent);Music->bAutoActivate=false;Music->bAllowSpatialization=false;
}
void ACrossingScenePresentation::BeginPlay(){
 Super::BeginPlay();
 if(auto* GI=GetGameInstance())if(auto* N=GI->GetSubsystem<UCrossingNarrative>()){
 N->OnNodeChanged.AddDynamic(this,&ACrossingScenePresentation::NodeChanged);
 NodeChanged(N->GetState().Node);
 }
}
void ACrossingScenePresentation::SkipSequence(){
 if(Player)Player->Stop();
 if(IsValid(SequenceActor))SequenceActor->Destroy();
 Player=nullptr;SequenceActor=nullptr;
}
void ACrossingScenePresentation::StopPresentation(){
 SkipSequence();Voice->Stop();Music->Stop();CurrentMusic=nullptr;
}
void ACrossingScenePresentation::NodeChanged(FName NodeId){
 SkipSequence();Voice->Stop();
 const auto* E=Entries.FindByPredicate([NodeId](const FCrossingPresentationEntry& Entry){return Entry.NodeId==NodeId;});
 if(!E){Music->Stop();CurrentMusic=nullptr;return;}
 if(E->Dialogue){Voice->SetSound(E->Dialogue);Voice->Play();}
 if(E->Music!=CurrentMusic){Music->Stop();CurrentMusic=E->Music;if(CurrentMusic){Music->SetSound(CurrentMusic);Music->Play();}}
 if(E->Sequence){
 FMovieSceneSequencePlaybackSettings Settings;
 ALevelSequenceActor* Spawned=nullptr;
 Player=ULevelSequencePlayer::CreateLevelSequencePlayer(this,E->Sequence,Settings,Spawned);
 SequenceActor=Spawned;
 if(Player)Player->Play();
 }
}
void ACrossingScenePresentation::EndPlay(const EEndPlayReason::Type Reason){
 if(auto* GI=GetGameInstance())if(auto* N=GI->GetSubsystem<UCrossingNarrative>())N->OnNodeChanged.RemoveDynamic(this,&ACrossingScenePresentation::NodeChanged);
 StopPresentation();Super::EndPlay(Reason);
}
