#include "CrossingGameMode.h"
#include "CrossingCharacter.h"
#include "CrossingPlayerController.h"
#include "CrossingMarketHUD.h"
#include "CrossingMarketBlockout.h"
#include "MarketEncounter.h"
#include "EngineUtils.h"
#include "Engine/World.h"
#include "GameFramework/Controller.h"
ACrossingGameMode::ACrossingGameMode(){DefaultPawnClass=ACrossingCharacter::StaticClass();HUDClass=ACrossingMarketHUD::StaticClass();PlayerControllerClass=ACrossingPlayerController::StaticClass();}
void ACrossingGameMode::RestartPlayer(AController* NewPlayer){
 Super::RestartPlayer(NewPlayer);
 if(!bBuildMissingMarket || !IsValid(NewPlayer) || !IsValid(NewPlayer->GetPawn()) || !GetWorld()) return;
 for(TActorIterator<AMarketEncounter> It(GetWorld());It;++It) return; // authored encounter always wins
 for(TActorIterator<ACrossingMarketBlockout> It(GetWorld());It;++It) return;
 APawn* Pawn=NewPlayer->GetPawn();
 const FRotator Facing(0,NewPlayer->GetControlRotation().Yaw,0);
 FActorSpawnParameters Params;
 Params.SpawnCollisionHandlingOverride=ESpawnActorCollisionHandlingMethod::AlwaysSpawn;
 GetWorld()->SpawnActor<ACrossingMarketBlockout>(Pawn->GetActorLocation(),Facing,Params);
}
