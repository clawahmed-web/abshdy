#include "CrossingMarketHUD.h"
#include "CrossingNarrative.h"
#include "CrossingChapterDirector.h"
#include "CrossingPlayerController.h"
#include "CanvasItem.h"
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
 const auto* PC=Cast<ACrossingPlayerController>(PlayerOwner);
 const float Scale=PC&&PC->IsLargeText()?1.15f:1.f;
 const float X=Canvas->ClipX*.04f, Y=Canvas->ClipY*.58f;
 const float Width=Canvas->ClipX*.92f;
 auto* Font=GEngine?GEngine->GetMediumFont():nullptr;
 auto* Small=GEngine?GEngine->GetSmallFont():nullptr;
 DrawText(TEXT("WASD Move | Shift Sprint | Space Jump | C Camera | F5 Save | F9 Load"),FLinearColor::White,X,Canvas->ClipY*.04f,Small);
 DrawText(TEXT("F6 Large text | F7 Graphics | F8 Audio | K Skip cinematic"),FLinearColor::White,X,Canvas->ClipY*.07f,Small);
 if(PC&&PC->IsAudioMuted())DrawText(TEXT("Audio muted"),FLinearColor(1,.8f,.2f),Canvas->ClipX*.76f,Canvas->ClipY*.04f,Small);
 if(PC&&PC->GetPerformancePreset()>=0)DrawText(FString::Printf(TEXT("Graphics: %s"),PC->GetPerformancePreset()==0?TEXT("Low"):PC->GetPerformancePreset()==1?TEXT("Medium"):TEXT("High")),FLinearColor::White,X,Canvas->ClipY*.10f,Small);
 if(Controlled&&!Controlled->GetStatusMessage().IsEmpty())DrawText(Controlled->GetStatusMessage().ToString(),FLinearColor(1,.8f,.2f),X,Canvas->ClipY*.14f,Font);
 DrawRect(FLinearColor(.015f,.02f,.03f,.93f),X-8,Y-8,Width,Canvas->ClipY*.40f);
 DrawText(FString::Printf(TEXT("Chapter %d | %s"),N.Chapter,*N.Speaker.ToString()),FLinearColor(.9f,.75f,.45f),X,Y,Font,Scale);
 // Word-wrap the dialogue using measured canvas width.
 FString Line;
 TArray<FString> Words;N.Line.ToString().ParseIntoArrayWS(Words);
 float TextY=Y+28.f*Scale;
 for(const FString& Word:Words){
  const FString Candidate=Line.IsEmpty()?Word:Line+TEXT(" ")+Word;
  float TW=0.f,TH=0.f;GetTextSize(Candidate,TW,TH,Font,Scale);
  if(TW>Width-32.f&&!Line.IsEmpty()){
   DrawText(Line,FLinearColor::White,X,TextY,Font,Scale);TextY+=24.f*Scale;Line=Word;
  }else Line=Candidate;
 }
 if(!Line.IsEmpty())DrawText(Line,FLinearColor::White,X,TextY,Font,Scale);
 const float ChoiceY=TextY+29.f*Scale;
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
   DrawText(bNear?TEXT("Press E / controller X to observe the dispute."):FString::Printf(TEXT("Market dispute: %.1f m. Follow the marker."),Best/100.f),FLinearColor::White,X,ChoiceY,Font);
   const FVector Delta=Nearest->GetActorLocation()-Pawn->GetActorLocation();
   const float Relative=FMath::FindDeltaAngleDegrees(PlayerOwner->GetControlRotation().Yaw,Delta.Rotation().Yaw);
   const TCHAR* Direction=FMath::Abs(Relative)<20.f?TEXT("AHEAD"):(Relative>0.f?TEXT("TURN RIGHT"):TEXT("TURN LEFT"));
   if(!bNear)DrawText(Direction,FLinearColor(1,.8f,.2f),X,ChoiceY+25.f,Font);
   FVector2D Screen;
   if(PlayerOwner->ProjectWorldLocationToScreen(Nearest->GetActorLocation()+FVector(0,0,150),Screen)){
    if(Screen.X>65&&Screen.X<Canvas->ClipX-65&&Screen.Y>0&&Screen.Y<Canvas->ClipY*.55f)
     DrawText(TEXT("MARKET DISPUTE"),FLinearColor(1,.8f,.2f),Screen.X-65,Screen.Y,Font);
   }
  }else DrawText(TEXT("No market encounter is available in this level."),FLinearColor::Yellow,X,Y+55,Font);
 }
 else if(N.bEnding)Button(TEXT("Restart"),TEXT("Restart adventure [F10]"),X,ChoiceY,Width-20.f,36.f,Scale);
 else {
  const float Available=FMath::Max(0.f,Canvas->ClipY*.97f-ChoiceY);
  const float H=FMath::Min(38.f*Scale,Available/FMath::Max(1,Choices.Num())-4.f);
  if(H>=18.f)for(int32 I=0;I<Choices.Num();++I)
   Button(FName(*FString::Printf(TEXT("Choice%d"),I)),FString::Printf(TEXT("%d. %s"),I+1,*Choices[I].Label.ToString()),X,ChoiceY+I*(H+4.f),Width-20.f,H,Scale);
 }
}
void ACrossingMarketHUD::Button(FName Id,const FString& Label,float X,float Y,float W,float H,float Scale){
 DrawRect(FLinearColor(.10f,.14f,.19f,.98f),X,Y,W,H);
 DrawRect(FLinearColor(.85f,.65f,.25f),X,Y,3.f,H);
 DrawText(Label,FLinearColor::White,X+12.f,Y+4.f,GEngine?GEngine->GetMediumFont():nullptr,Scale);
 AddHitBox(FVector2D(X,Y),FVector2D(W,H),Id,true);
}
void ACrossingMarketHUD::NotifyHitBoxClick(FName BoxName){
 Super::NotifyHitBoxClick(BoxName);
 if(!GetGameInstance())return;
 auto* Director=GetGameInstance()->GetSubsystem<UCrossingChapterDirector>();
 if(!Director)return;
 if(BoxName==TEXT("Restart"))Director->RestartChapters();
 else if(BoxName==TEXT("Choice0"))Director->ChooseIndex(0);
 else if(BoxName==TEXT("Choice1"))Director->ChooseIndex(1);
 else if(BoxName==TEXT("Choice2"))Director->ChooseIndex(2);
}
