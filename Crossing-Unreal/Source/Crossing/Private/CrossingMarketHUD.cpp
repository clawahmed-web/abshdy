#include "CrossingMarketHUD.h"
#include "CrossingNarrative.h"
#include "Engine/Canvas.h"
#include "Engine/Engine.h"
#include "Engine/GameInstance.h"
#include "EngineUtils.h"
#include "MarketEncounter.h"
#include "CrossingCharacter.h"
#include "GameFramework/PlayerController.h"
#include "GameFramework/Pawn.h"
#include "Components/SphereComponent.h"
void ACrossingMarketHUD::DrawHUD(){
 Super::DrawHUD();
 if(!Canvas||!GetGameInstance())return;
 auto* S=GetGameInstance()->GetSubsystem<UCrossingNarrative>();
 if(!S)return;
 const auto N=S->GetCurrentNode();
 const auto Choices=S->GetChoices();
 const auto* Controlled=PlayerOwner?Cast<ACrossingCharacter>(PlayerOwner->GetPawn()):nullptr;
 const float X=Canvas->ClipX*.04f, Y=Canvas->ClipY*.64f;
 auto* Font=GEngine?GEngine->GetMediumFont():nullptr;
 auto* Small=GEngine?GEngine->GetSmallFont():nullptr;
 DrawText(TEXT("WASD Move | Shift Sprint | Space Jump | C Camera | F5 Save | F9 Load"),FLinearColor::White,X,Canvas->ClipY*.04f,Small);
 if(Controlled&&!Controlled->GetStatusMessage().IsEmpty())DrawText(Controlled->GetStatusMessage().ToString(),FLinearColor(1,.8f,.2f),X,Canvas->ClipY*.09f,Font);
 DrawRect(FLinearColor(.015f,.02f,.03f,.88f),X-8,Y-8,Canvas->ClipX*.92f,Canvas->ClipY*.34f);
 DrawText(FString::Printf(TEXT("Chapter %d | %s"),N.Chapter,*N.Speaker.ToString()),FLinearColor(.9f,.75f,.45f),X,Y,Font);
 DrawText(N.Line.ToString(),FLinearColor::White,X,Y+26,Font);
 if(N.Id==TEXT("arrival")){
  const auto* Pawn=PlayerOwner?PlayerOwner->GetPawn():nullptr;
  AMarketEncounter* Nearest=nullptr;
  float Best=MAX_flt;
  if(Pawn)for(TActorIterator<AMarketEncounter> It(GetWorld());It;++It){
   const float D=FVector::Dist(Pawn->GetActorLocation(),It->GetActorLocation());
   if(D<Best){Best=D;Nearest=*It;}
  }
  if(Nearest){
   const auto* Character=Cast<ACrossingCharacter>(Pawn);
   const float Range=Character?FMath::Min(Character->InteractionRange,Nearest->EncounterZone->GetScaledSphereRadius()):Nearest->EncounterZone->GetScaledSphereRadius();
   const bool bNear=Best<=Range;
   DrawText(bNear?TEXT("Press E / controller X to observe the dispute."):FString::Printf(TEXT("Market dispute: %.1f m. Follow the marker."),Best/100.f),FLinearColor::White,X,Y+55,Font);
   const FVector Delta=Nearest->GetActorLocation()-Pawn->GetActorLocation();
   const float Relative=FMath::FindDeltaAngleDegrees(PlayerOwner->GetControlRotation().Yaw,Delta.Rotation().Yaw);
   const TCHAR* Direction=FMath::Abs(Relative)<20.f?TEXT("AHEAD"):(Relative>0.f?TEXT("TURN RIGHT"):TEXT("TURN LEFT"));
   if(!bNear)DrawText(Direction,FLinearColor(1,.8f,.2f),X,Y+80,Font);
   FVector2D Screen;
   if(PlayerOwner->ProjectWorldLocationToScreen(Nearest->GetActorLocation()+FVector(0,0,150),Screen)){
    if(Screen.X>65&&Screen.X<Canvas->ClipX-65&&Screen.Y>0&&Screen.Y<Canvas->ClipY*.62f)
     DrawText(TEXT("MARKET DISPUTE"),FLinearColor(1,.8f,.2f),Screen.X-65,Screen.Y,Font);
   }
  }else DrawText(TEXT("No market encounter is available in this level."),FLinearColor::Yellow,X,Y+55,Font);
 }
 else if(N.bEnding)DrawText(TEXT("END OF STORY | F10 Restart adventure"),FLinearColor(.9f,.75f,.45f),X,Y+55,Font);
 else for(int32 I=0;I<Choices.Num();++I)DrawText(FString::Printf(TEXT("%d. %s"),I+1,*Choices[I].Label.ToString()),FLinearColor::White,X,Y+55+I*22,Font);
}
