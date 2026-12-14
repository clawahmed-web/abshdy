#include "MarketEncounter.h"
#include "CrossingCharacter.h"
#include "CrossingNPC.h"
#include "Components/SphereComponent.h"
#include "Engine/GameInstance.h"
AMarketEncounter::AMarketEncounter(){
 EncounterZone=CreateDefaultSubobject<USphereComponent>(TEXT("EncounterZone"));
 RootComponent=EncounterZone;
 EncounterZone->InitSphereRadius(260.f);
 EncounterZone->SetCollisionEnabled(ECollisionEnabled::NoCollision);
}
void AMarketEncounter::BeginPlay(){
 Super::BeginPlay();
 if(auto* GI=GetGameInstance())if(auto* S=GI->GetSubsystem<UMarketStory>()){
 S->OnStageChanged.AddDynamic(this,&AMarketEncounter::HandleStage);
 HandleStage(S->GetStage());
 }
}
void AMarketEncounter::EndPlay(const EEndPlayReason::Type Reason){
 if(auto* GI=GetGameInstance())if(auto* S=GI->GetSubsystem<UMarketStory>())S->OnStageChanged.RemoveDynamic(this,&AMarketEncounter::HandleStage);
 Super::EndPlay(Reason);
}
bool AMarketEncounter::TryObserve(ACrossingCharacter* Player){
 if(!IsValid(Player)||FVector::DistSquared(Player->GetActorLocation(),GetActorLocation())>FMath::Square(EncounterZone->GetScaledSphereRadius()))return false;
 if(auto* GI=GetGameInstance())if(auto* S=GI->GetSubsystem<UMarketStory>())return S->ObserveQuarrel();
 return false;
}
void AMarketEncounter::SetParticipants(AActor* InYemen,AActor* InAseel,AActor* InMerchant){
 Yemen=InYemen;Aseel=InAseel;Merchant=InMerchant;
 if(auto* GI=GetGameInstance())if(auto* S=GI->GetSubsystem<UMarketStory>())HandleStage(S->GetStage());
}
void AMarketEncounter::HandleStage(EMarketStage Stage){
 AActor* Participants[]={Yemen.Get(),Aseel.Get(),Merchant.Get()};
 for(auto* Actor:Participants)if(auto* NPC=Cast<ACrossingNPC>(Actor))NPC->ReactToMarket(Stage);
 OnEncounterStage(Stage);
}
