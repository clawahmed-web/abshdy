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
 Ambience=CreateDefaultSubobject<UAudioComponent>(TEXT("Ambience"));
 Ambience->SetupAttachment(RootComponent);Ambience->bAutoActivate=false;Ambience->bAllowSpatialization=false;
}
void ACrossingScenePresentation::BeginPlay(){
 Super::BeginPlay();
 if(auto* GI=GetGameInstance())if(auto* N=GI->GetSubsystem<UCrossingNarrative>()){
 N->OnNodeChanged.AddDynamic(this,&ACrossingScenePresentation::NodeChanged);
 NodeChanged(N->GetState().Node);
 }
}
void ACrossingScenePresentation::SkipSequence(){
 if(Player){Player->OnFinished.RemoveDynamic(this,&ACrossingScenePresentation::SequenceFinished);Player->Stop();}
 if(IsValid(SequenceActor))SequenceActor->Destroy();
 Player=nullptr;SequenceActor=nullptr;
}
void ACrossingScenePresentation::StopPresentation(){
 SkipSequence();Voice->Stop();Music->Stop();Ambience->Stop();CurrentMusic=nullptr;CurrentAmbience=nullptr;
}
void ACrossingScenePresentation::NodeChanged(FName NodeId){
 SkipSequence();Voice->Stop();
 const auto* E=Entries.FindByPredicate([NodeId](const FCrossingPresentationEntry& Entry){return Entry.NodeId==NodeId;});
 if(!E){Music->Stop();Ambience->Stop();CurrentMusic=nullptr;CurrentAmbience=nullptr;return;}
 VoiceGain=FMath::Clamp(E->DialogueVolume,0.f,1.f);
 MusicGain=FMath::Clamp(E->MusicVolume,0.f,1.f);
 AmbienceGain=FMath::Clamp(E->AmbienceVolume,0.f,1.f);
 RefreshVolume();
 if(E->Dialogue){Voice->SetSound(E->Dialogue);Voice->Play();}
 if(E->Music!=CurrentMusic){Music->Stop();CurrentMusic=E->Music;if(CurrentMusic){Music->SetSound(CurrentMusic);Music->Play();}}
 if(E->Ambience!=CurrentAmbience){Ambience->Stop();CurrentAmbience=E->Ambience;if(CurrentAmbience){Ambience->SetSound(CurrentAmbience);Ambience->Play();}}
 if(E->Sequence){
 FMovieSceneSequencePlaybackSettings Settings;
 ALevelSequenceActor* Spawned=nullptr;
 Player=ULevelSequencePlayer::CreateLevelSequencePlayer(this,E->Sequence,Settings,Spawned);
 SequenceActor=Spawned;
 if(Player){Player->OnFinished.AddDynamic(this,&ACrossingScenePresentation::SequenceFinished);Player->Play();}
 }
}
void ACrossingScenePresentation::EndPlay(const EEndPlayReason::Type Reason){
 if(auto* GI=GetGameInstance())if(auto* N=GI->GetSubsystem<UCrossingNarrative>())N->OnNodeChanged.RemoveDynamic(this,&ACrossingScenePresentation::NodeChanged);
 StopPresentation();Super::EndPlay(Reason);
}

bool ACrossingScenePresentation::IsSequencePlaying()const{return IsValid(Player.Get())&&Player->IsPlaying();}
void ACrossingScenePresentation::SequenceFinished(){
 // Keep the finished actor until the next node or explicit skip to avoid destroying it during its own delegate.
}
void ACrossingScenePresentation::SetMasterVolume(float Volume){MasterVolume=FMath::Clamp(Volume,0.f,1.f);RefreshVolume();}
void ACrossingScenePresentation::RefreshVolume(){
 Voice->SetVolumeMultiplier(VoiceGain*MasterVolume);
 Music->SetVolumeMultiplier(MusicGain*MasterVolume);
 Ambience->SetVolumeMultiplier(AmbienceGain*MasterVolume);
}
