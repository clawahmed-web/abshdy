#include "CrossingMarketHUD.h"
#include "CrossingPreviewCatalog.h"
#include "CrossingMarketBlockout.h"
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
#include "CrossingInspectable.h"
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
 if(PC&&PC->IsWorldMapOpen()){DrawWorldMap();return;}
 if(PC&&PC->IsJournalOpen()){DrawJournal();return;}
 const float Scale=PC&&PC->IsLargeText()?1.15f:1.f;
 const float X=Canvas->ClipX*.04f, Y=Canvas->ClipY*.58f;
 const float Width=Canvas->ClipX*.92f;
 auto* Font=GEngine?GEngine->GetMediumFont():nullptr;
 auto* Small=GEngine?GEngine->GetSmallFont():nullptr;
 DrawText(TEXT("WASD Move | Shift Sprint | Space Jump | C Camera | F5 Save | F9 Load"),FLinearColor::White,X,Canvas->ClipY*.04f,Small);
 DrawText(TEXT("F6 Large text | F7 Graphics | F8 Audio | K Skip | M Map | J Journal"),FLinearColor::White,X,Canvas->ClipY*.07f,Small);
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
 if(Controlled){
  if(Controlled->IsChallengeActive()){
   const float Left=Controlled->GetChallengeRemaining();
   DrawText(FString::Printf(TEXT("Practice: %.1fs | inspect a clue"),Left),FLinearColor::Yellow,X,Canvas->ClipY*.43f,Small);
   DrawRect(FLinearColor(.12f,.16f,.2f),X,Canvas->ClipY*.46f,220,8);
   DrawRect(FLinearColor(.8f,.65f,.2f),X,Canvas->ClipY*.46f,220*FMath::Clamp(Left/20.f,0.f,1.f),8);
  }
  DrawText(Controlled->GetRevealCooldown()>0.f?FString::Printf(TEXT("Q Clue sense: %.0fs cooldown"),Controlled->GetRevealCooldown()):FString(TEXT("Q Clue sense | T Practice")),FLinearColor(.65f,.85f,1.f),X,Canvas->ClipY*.18f,Small);
  if(Controlled->GetRevealRemaining()>0.f){
   for(TActorIterator<ACrossingInspectable> It(GetWorld());It;++It){
    if(!It->IsRelevant(Controlled)||FVector::DistSquared(It->GetActorLocation(),Controlled->GetActorLocation())>FMath::Square(1200.f))continue;
    FVector2D P;
    if(PlayerOwner->ProjectWorldLocationToScreen(It->GetActorLocation()+FVector(0,0,100),P)&&P.X>=0&&P.X<Canvas->ClipX-100&&P.Y>=0&&P.Y<Canvas->ClipY*.40f)
     DrawText(It->Label.ToString(),FLinearColor(.45f,.9f,1.f),P.X,P.Y,Small);
   }
  }
 }
 if(Controlled)if(const auto* Object=Controlled->FindInspectable())DrawText(FString::Printf(TEXT("E Inspect: %s"),*Object->Label.ToString()),FLinearColor(.5f,.85f,1.f),X,Canvas->ClipY*.51f,Small);
 if(N.Id==TEXT("arrival")){
  const APawn* Pawn=PlayerOwner?PlayerOwner->GetPawn():nullptr;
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
   if(bNear)Button(TEXT("Observe"),TEXT("Observe dispute [E]"),X,ChoiceY+35.f,Width-20.f,36.f,Scale);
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
 if(auto* PC=Cast<ACrossingPlayerController>(PlayerOwner))if(PC->IsWorldMapOpen()){
  const FString Id=BoxName.ToString();
  if(BoxName==TEXT("MapClose"))PC->ToggleWorldMap();
  else if(BoxName==TEXT("MapPrev"))MapPage=FMath::Max(0,MapPage-1);
  else if(BoxName==TEXT("MapNext"))MapPage=FMath::Min(static_cast<int32>((UE_ARRAY_COUNT(CrossingPreviewCatalog::Locations)-1)/12),MapPage+1);
  else if(Id.StartsWith(TEXT("MapVisit"))){
   const FString Number=Id.Mid(8);
   if(Number.IsNumeric()){
    const int32 Index=FCString::Atoi(*Number);
    if(Index>=0&&Index<UE_ARRAY_COUNT(CrossingPreviewCatalog::Locations))for(TActorIterator<ACrossingMarketBlockout> It(GetWorld());It;++It){
     if(It->VisitPreviewLocation(FName(CrossingPreviewCatalog::Locations[Index].Id)))PC->ToggleWorldMap();
     break;
    }
   }
  }
  return;
 }
 if(auto* PC=Cast<ACrossingPlayerController>(PlayerOwner))if(PC->IsJournalOpen()){
  if(BoxName==TEXT("JournalClose"))PC->ToggleJournal();
  else if(auto* Pawn=Cast<ACrossingCharacter>(PlayerOwner->GetPawn())){
   if(BoxName==TEXT("JournalSave"))Pawn->QuickSave();
   else if(BoxName==TEXT("JournalLoad")){Pawn->QuickLoad();PC->ToggleJournal();}
  }
  return;
 }
 if(BoxName==TEXT("Observe")){if(auto* Pawn=Cast<ACrossingCharacter>(PlayerOwner?PlayerOwner->GetPawn():nullptr))Pawn->Interact();return;}
 auto* Director=GetGameInstance()->GetSubsystem<UCrossingChapterDirector>();
 if(!Director)return;
 if(BoxName==TEXT("Restart"))Director->RestartChapters();
 else if(BoxName==TEXT("Choice0"))Director->ChooseIndex(0);
 else if(BoxName==TEXT("Choice1"))Director->ChooseIndex(1);
 else if(BoxName==TEXT("Choice2"))Director->ChooseIndex(2);
}

void ACrossingMarketHUD::DrawWorldMap(){
 const float X=Canvas->ClipX*.05f,Y=Canvas->ClipY*.06f,W=Canvas->ClipX*.90f,H=Canvas->ClipY*.88f;
 DrawRect(FLinearColor(.02f,.035f,.05f,.97f),X,Y,W,H);
 auto* Font=GEngine?GEngine->GetMediumFont():nullptr;
 auto* Story=GetGameInstance()->GetSubsystem<UCrossingNarrative>();
 bool bCanVisit=false;
 FName Current;
 if(Story){const auto Node=Story->GetCurrentNode();Current=Node.Scene;bCanVisit=Node.bEnding;}
 bool bHasPreview=false;
 for(TActorIterator<ACrossingMarketBlockout> It(GetWorld());It;++It){
  bHasPreview=true;
  if(bCanVisit&&!It->GetPreviewLocation().IsNone())Current=It->GetPreviewLocation();
  break;
 }
 bCanVisit=bCanVisit&&bHasPreview;
 DrawText(TEXT("WORLD ATLAS | 69 approved locations"),FLinearColor(.95f,.76f,.38f),X+12,Y+12,Font);
 DrawText(bCanVisit?TEXT("Post-story preview: select a location"):TEXT("Complete the story to unlock preview travel."),FLinearColor::White,X+12,Y+42,Font);
 const int32 Pages=(UE_ARRAY_COUNT(CrossingPreviewCatalog::Locations)+11)/12;
 MapPage=FMath::Clamp(MapPage,0,Pages-1);
 const float Gap=8.f,Col=(W-36.f)/2.f,Row=(H-145.f)/6.f;
 if(Row<24.f)return;
 for(int32 I=0;I<12;++I){
  const int32 Index=MapPage*12+I;if(Index>=UE_ARRAY_COUNT(CrossingPreviewCatalog::Locations))break;
  const auto& L=CrossingPreviewCatalog::Locations[Index];
  const float BX=X+12+(I%2)*(Col+Gap),BY=Y+76+(I/2)*Row;
  const FString Label=FString::Printf(TEXT("%s | %s%s"),L.Region,L.Id,FName(L.Id)==Current?TEXT(" *"):TEXT(""));
  if(bCanVisit)Button(FName(*FString::Printf(TEXT("MapVisit%d"),Index)),Label,BX,BY,Col,Row-5.f,.85f);
  else DrawText(Label,FName(L.Id)==Current?FLinearColor::Yellow:FLinearColor::White,BX,BY+6,Font,.85f);
 }
 const float Bottom=Y+H-48;
 Button(TEXT("MapPrev"),TEXT("Previous"),X+12,Bottom,W*.20f,34.f,.9f);
 Button(TEXT("MapNext"),TEXT("Next"),X+W*.25f,Bottom,W*.20f,34.f,.9f);
 Button(TEXT("MapClose"),TEXT("Close [M]"),X+W*.70f,Bottom,W*.27f,34.f,.9f);
 DrawText(FString::Printf(TEXT("%d / %d"),MapPage+1,Pages),FLinearColor::White,X+W*.50f,Bottom+7,Font);
}

void ACrossingMarketHUD::DrawJournal(){
 const float X=Canvas->ClipX*.05f,Y=Canvas->ClipY*.06f,W=Canvas->ClipX*.90f,H=Canvas->ClipY*.88f;
 DrawRect(FLinearColor(.02f,.035f,.05f,.98f),X,Y,W,H);
 auto* Font=GEngine?GEngine->GetMediumFont():nullptr;
 auto* Small=GEngine?GEngine->GetSmallFont():nullptr;
 auto* Story=GetGameInstance()->GetSubsystem<UCrossingNarrative>();if(!Story)return;
 const auto State=Story->GetState();const auto Visited=Story->GetVisitedNodes();
 DrawText(TEXT("ADVENTURE JOURNAL"),FLinearColor(.95f,.76f,.38f),X+12,Y+12,Font);
 DrawText(FString::Printf(TEXT("Yemen: %d | Aseel: %d"),State.Relationships.FindRef(TEXT("Yemen")),State.Relationships.FindRef(TEXT("Aseel"))),FLinearColor::White,X+12,Y+43,Font);
 const float Step=FMath::Clamp((H-145.f)/FMath::Max(1,Visited.Num()),18.f,32.f);
 for(int32 I=0;I<Visited.Num();++I){
  const auto& N=Visited[I];
  const FString Choice=State.History.IsValidIndex(I)?FString::Printf(TEXT(" -> %s"),*State.History[I].ToString()):TEXT(" [current]");
  DrawText(FString::Printf(TEXT("Chapter %d | %s%s"),N.Chapter,*N.Id.ToString(),*Choice),I==Visited.Num()-1?FLinearColor::Yellow:FLinearColor::White,X+12,Y+78+Step*I,Small);
 }
 if(auto* C=Cast<ACrossingCharacter>(PlayerOwner->GetPawn()))DrawText(C->GetStatusMessage().ToString(),FLinearColor::Yellow,X+12,Y+H-75,Small);
 const float Bottom=Y+H-48;
 Button(TEXT("JournalSave"),TEXT("Save [F5]"),X+12,Bottom,W*.28f,34.f,.9f);
 Button(TEXT("JournalLoad"),TEXT("Load [F9]"),X+W*.34f,Bottom,W*.28f,34.f,.9f);
 Button(TEXT("JournalClose"),TEXT("Close [J]"),X+W*.70f,Bottom,W*.27f,34.f,.9f);
}
