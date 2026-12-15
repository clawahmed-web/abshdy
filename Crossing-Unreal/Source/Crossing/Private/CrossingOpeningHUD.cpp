#include "CrossingOpeningHUD.h"
#include "CrossingOpeningGameMode.h"
#include "Engine/Canvas.h"
#include "Engine/Engine.h"
#include "Engine/Font.h"
#include "Engine/World.h"
#include "GameFramework/PlayerController.h"
void ACrossingOpeningHUD::DrawHUD(){
 Super::DrawHUD();
 if(!Canvas||!GetWorld())return;
 const auto* GM=GetWorld()->GetAuthGameMode<ACrossingOpeningGameMode>();if(!GM)return;
 const float X=Canvas->ClipX*.05f,Y=Canvas->ClipY*.65f,W=Canvas->ClipX*.90f;
 if(GM->IsOpeningCinematic()){
  const float Bar=Canvas->ClipY*.12f;
  auto* Small=GEngine?GEngine->GetSmallFont():nullptr;
  auto* SubtitleFont=GM->IsOpeningArabic()&&GM->ArabicSubtitleFont?GM->ArabicSubtitleFont.Get():Small;
  DrawRect(FLinearColor::Black,0,0,Canvas->ClipX,Bar);
  DrawRect(FLinearColor::Black,0,Canvas->ClipY-Bar,Canvas->ClipX,Bar);
  DrawText(GM->GetOpeningSubtitle(),FLinearColor::White,X,Canvas->ClipY-Bar+5.f,SubtitleFont);
  DrawRect(FLinearColor(.35f,.65f,.85f),0,Canvas->ClipY-3.f,Canvas->ClipX*GM->GetOpeningCinematicProgress(),3.f);
  const float BW=Canvas->ClipX*.23f,BX=Canvas->ClipX-BW-8.f,BY=8.f,BH=FMath::Max(22.f,Bar-16.f);
  DrawRect(FLinearColor(.12f,.17f,.21f,.95f),BX,BY,BW,BH);
  DrawText(GM->IsOpeningArabic()?FString(UTF8_TO_TCHAR("تخطي [F11]")):FString(TEXT("Skip [F11]")),FLinearColor::White,BX+5.f,BY+4.f,SubtitleFont);
  AddHitBox(FVector2D(BX,BY),FVector2D(BW,BH),TEXT("OpeningSkipCinematic"),true);
  return;
 }
 // Asset-free screen-space rain preview, deliberately bounded for low-end devices.
 const int32 RainCount=GM->GetOpeningRainStreakCount();
 const float RainTime=FMath::Fmod(GetWorld()->GetTimeSeconds(),100.f);
 for(int32 I=0;I<RainCount;++I){
  const float RX=FMath::Fmod(I*137.37f+RainTime*55.f,Canvas->ClipX+30.f)-15.f;
  const float RY=FMath::Fmod(I*83.13f+RainTime*(380.f+(I%5)*35.f),Canvas->ClipY+30.f)-15.f;
  DrawLine(RX,RY,RX-6.f,RY+20.f,FLinearColor(.57f,.72f,.88f,.30f),1.f);
 }
 DrawRect(FLinearColor(.02f,.03f,.04f,.93f),X-10,Y-10,W,Canvas->ClipY*.33f);
 auto* Font=GEngine?GEngine->GetMediumFont():nullptr;
 auto* Small=GEngine?GEngine->GetSmallFont():nullptr;
 DrawText(TEXT("CROSSING | Opening prototype"),FLinearColor::Yellow,X,Y,Font);
 UFont* DialogueFont=GM->IsOpeningArabic()&&GM->ArabicSubtitleFont?GM->ArabicSubtitleFont.Get():Small;
 const float LangX=Canvas->ClipX*.76f,LangW=Canvas->ClipX*.18f;
 DrawRect(FLinearColor(.12f,.17f,.21f,.95f),LangX,6.f,LangW,28.f);
 DrawText(GM->IsOpeningArabic()?TEXT("AR | F8"):TEXT("EN | F8"),FLinearColor::White,LangX+5.f,12.f,Small);
 AddHitBox(FVector2D(LangX,6.f),FVector2D(LangW,28.f),TEXT("OpeningLanguage"),true);
 if(GM->IsOpeningMenu()){
  const bool bCanContinue=GM->HasOpeningCheckpoint();
  DrawText(bCanContinue?TEXT("Saved journey available. New Game replaces it."):TEXT("No valid saved journey."),FLinearColor::White,X,Y+30,Small);
  const float BW=(W-24.f)/2.f,BY=Y+60.f;
  DrawRect(bCanContinue?FLinearColor(.12f,.32f,.23f):FLinearColor(.12f,.12f,.12f),X,BY,BW,38.f);
  DrawText(TEXT("Continue Game [F9]"),bCanContinue?FLinearColor::White:FLinearColor::Gray,X+8,BY+10,Small);
  if(bCanContinue)AddHitBox(FVector2D(X,BY),FVector2D(BW,38.f),TEXT("OpeningContinue"),true);
  DrawRect(FLinearColor(.12f,.17f,.21f),X+BW+8,BY,BW,38.f);
  DrawText(TEXT("New Game"),FLinearColor::White,X+BW+16,BY+10,Small);
  AddHitBox(FVector2D(X+BW+8,BY),FVector2D(BW,38.f),TEXT("OpeningNew"),true);
  DrawText(GM->GetOpeningSaveStatus(),FLinearColor::Yellow,X,Y-30.f,Small);
  return;
 }
 DrawText(GM->GetOpeningSaveStatus(),FLinearColor::Yellow,X,Y-30.f,Small);
 DrawRect(FLinearColor(.02f,.03f,.04f,.88f),X-8,48.f,W,92.f);
 DrawText(GM->GetOpeningAudioText()+TEXT(" | F7 Mute / F10 Replay voice"),FLinearColor(.7f,.85f,1.f),X,118.f,Small);
 DrawText(GM->GetOpeningClockText()+TEXT(" | ")+GM->GetOpeningWeatherText()+TEXT(" | F5/F9 Save/Load | F6 Rain detail"),FLinearColor::Yellow,X,96.f,Small);
 DrawText(GM->GetOpeningQuestText(),FLinearColor::White,X,54.f,Small);
 DrawText(GM->GetOpeningEventText(),FLinearColor(.7f,.85f,1.f),X,75.f,Small);
 FVector Target;
 if(PlayerOwner&&GM->GetObjectiveMarker(Target)){
  FVector2D Screen;
  const bool bProjected=PlayerOwner->ProjectWorldLocationToScreen(Target,Screen);
  const float Right=Canvas->ClipX-30.f,Bottom=Y-35.f;
  const bool bVisible=bProjected&&Screen.X>=30.f&&Screen.X<=Right&&Screen.Y>=30.f&&Screen.Y<=Bottom;
  if(bVisible){
   const FLinearColor Tint=GM->CanChooseOpening()?FLinearColor(.3f,1.f,.5f):FLinearColor::Yellow;
   DrawLine(Screen.X-10,Screen.Y,Screen.X,Screen.Y+10,Tint,3.f);
   DrawLine(Screen.X,Screen.Y+10,Screen.X+10,Screen.Y,Tint,3.f);
   DrawLine(Screen.X+10,Screen.Y,Screen.X,Screen.Y-10,Tint,3.f);
   DrawLine(Screen.X,Screen.Y-10,Screen.X-10,Screen.Y,Tint,3.f);
   DrawText(TEXT("OBJECTIVE"),Tint,Screen.X-35,Screen.Y-30,Small);
  }else{
   FVector View;FRotator Rotation;PlayerOwner->GetPlayerViewPoint(View,Rotation);
   const FVector Local=Rotation.UnrotateVector(Target-View);
   const TCHAR* Hint=Local.X<0?TEXT("Turn around"):Local.Y<0?TEXT("Look left"):TEXT("Look right");
   DrawText(Hint,FLinearColor::Yellow,X,30.f,Font);
  }
 }
 FString Line,First,Second;
 switch(GM->GetStage()){
 case ECrossingOpeningStage::Farm:Line=TEXT("Khaled sees a strange light coming from the canal.");First=TEXT("Approach the canal");Second=TEXT("Go home");break;
 case ECrossingOpeningStage::Canal:Line=TEXT("His reflection appears. A hand pulls him into the water.");First=TEXT("Continue the crossing");break;
 case ECrossingOpeningStage::Desert:Line=TEXT("A lone traveller asks Khaled for help.");First=TEXT("Help the traveller");Second=TEXT("Choose the crime route [off-screen]");break;
 case ECrossingOpeningStage::CityEntry:Line=TEXT("The traveller has influence in the city. The guards let them in.");First=TEXT("Go to the palace");break;
 case ECrossingOpeningStage::Arrest:Line=TEXT("The guards recognise the stolen property and arrest Khaled.");First=TEXT("Continue to prison");break;
 case ECrossingOpeningStage::Prison:Line=TEXT("Yamen wants to escape.");First=TEXT("Help Yamen");Second=TEXT("Stay in prison");break;
 case ECrossingOpeningStage::King:Line=TEXT("The king is dying. Khaled knows a way to save him.");First=TEXT("Save the king");Second=TEXT("Let the king die");break;
 case ECrossingOpeningStage::HomeEnd:Line=TEXT("Khaled goes home. This journey ends.");First=TEXT("Restart");break;
 case ECrossingOpeningStage::RoyalStatus:Line=TEXT("Khaled earns standing at the royal court.");First=TEXT("Restart demo");break;
 case ECrossingOpeningStage::Coronation:Line=TEXT("Khaled enters the coronation path.");First=TEXT("Restart demo");break;
 case ECrossingOpeningStage::EscapePending:Line=TEXT("Escape route selected. Continuation pending.");First=TEXT("Restart demo");break;
 case ECrossingOpeningStage::StayPending:Line=TEXT("Prison route selected. Continuation pending.");First=TEXT("Restart demo");break;
 }
 if(GM->IsOpeningArabic()){
  switch(GM->GetStage()){
  case ECrossingOpeningStage::Farm:First=UTF8_TO_TCHAR("اقترب من الترعة");Second=UTF8_TO_TCHAR("عد إلى المنزل");break;
  case ECrossingOpeningStage::Canal:First=UTF8_TO_TCHAR("تابع العبور");break;
  case ECrossingOpeningStage::Desert:First=UTF8_TO_TCHAR("ساعد المسافر");Second=UTF8_TO_TCHAR("اختر المسار الآخر");break;
  case ECrossingOpeningStage::CityEntry:First=UTF8_TO_TCHAR("اذهب إلى القصر");break;
  case ECrossingOpeningStage::Arrest:First=UTF8_TO_TCHAR("تابع إلى السجن");break;
  case ECrossingOpeningStage::Prison:First=UTF8_TO_TCHAR("ساعد يمن");Second=UTF8_TO_TCHAR("ابق في السجن");break;
  case ECrossingOpeningStage::King:First=UTF8_TO_TCHAR("أنقذ الملك");Second=UTF8_TO_TCHAR("اترك الملك");break;
  default:First=UTF8_TO_TCHAR("ابدأ من جديد");break;
  }
 }
 Line=GM->GetOpeningSubtitle();
 DrawText(GM->GetOpeningRelationshipText(),FLinearColor(.8f,.9f,.75f),X,Y+18.f,Small);
 const FString Memory=GM->GetOpeningMemoryText();
 if(!Memory.IsEmpty())DrawText(Memory,FLinearColor(.7f,.85f,1.f),X,Y-54.f,Small);
 DrawText(Line,FLinearColor::White,X,Y+32,DialogueFont);
 if(!GM->CanChooseOpening()){
  DrawText(FString::Printf(TEXT("Approach objective: %.1f m"),GM->GetObjectiveDistance()/100.f),FLinearColor::Yellow,X,Y+58,Small);
  return;
 }
 const FString Optional=GM->GetOptionalDialogueLabel();
 if(!Optional.IsEmpty()){
  const float OY=Y-94.f;
  DrawRect(FLinearColor(.12f,.24f,.30f,.96f),X,OY,W-20.f,34.f);
  DrawText(FString::Printf(TEXT("3. %s"),*Optional),FLinearColor::White,X+8,OY+8,DialogueFont);
  AddHitBox(FVector2D(X,OY),FVector2D(W-20.f,34.f),TEXT("OpeningOptional"),true);
 }
 const float ButtonW=(W-24.f)/(Second.IsEmpty()?1.f:2.f);
 for(int32 I=0;I<(Second.IsEmpty()?1:2);++I){
  const float BX=X+I*(ButtonW+8.f),BY=Y+65.f;
  DrawRect(FLinearColor(.12f,.17f,.21f),BX,BY,ButtonW,38.f);
  DrawText(FString::Printf(TEXT("%d. %s"),I+1,I==0?*First:*Second),FLinearColor::White,BX+8,BY+10,DialogueFont);
  AddHitBox(FVector2D(BX,BY),FVector2D(ButtonW,38.f),I==0?TEXT("Opening0"):TEXT("Opening1"),true);
 }
}
void ACrossingOpeningHUD::NotifyHitBoxClick(FName BoxName){
 Super::NotifyHitBoxClick(BoxName);
 if(auto* GM=GetWorld()?GetWorld()->GetAuthGameMode<ACrossingOpeningGameMode>():nullptr){
  if(BoxName==TEXT("OpeningSkipCinematic"))GM->SkipOpeningCinematic();
  else if(BoxName==TEXT("OpeningLanguage"))GM->ToggleOpeningLanguage();
  else if(BoxName==TEXT("OpeningContinue"))GM->ContinueOpening();
  else if(BoxName==TEXT("OpeningNew"))GM->NewOpening();
  else if(BoxName==TEXT("OpeningOptional"))GM->ChooseOptionalDialogue();
  else if(BoxName==TEXT("Opening0"))GM->ChooseOpening(0);
  else if(BoxName==TEXT("Opening1"))GM->ChooseOpening(1);
 }
}
