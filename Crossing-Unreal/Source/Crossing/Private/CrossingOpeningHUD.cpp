#include "CrossingOpeningHUD.h"
#include "CrossingOpeningGameMode.h"
#include "CrossingOpeningMap.h"
#include "CrossingOpeningHistory.h"
#include "CrossingOpeningSettings.h"
#include "GameFramework/Pawn.h"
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
 if(GM->IsOpeningSettingsOpen()){
  auto* Small=GEngine?GEngine->GetSmallFont():nullptr;
  const float Top=42.f,RowH=FMath::Min(46.f,(Canvas->ClipY-Top-45.f)/9.f);
  DrawRect(FLinearColor(.02f,.035f,.055f,.99f),0,0,Canvas->ClipX,Canvas->ClipY);
  DrawText(TEXT("SETTINGS | F4 / Start"),FLinearColor::White,X,10.f,Small);
  for(int I=0;I<CrossingOpeningSettings::Count;++I){
   const float RY=Top+I*RowH,Side=FMath::Min(52.f,W*.13f);
   const bool Selected=I==GM->GetOpeningSettingsSelection();
   DrawRect(Selected?FLinearColor(.17f,.31f,.40f):FLinearColor(.09f,.14f,.19f),X,RY,W,RowH-3.f);
   DrawText(GM->GetOpeningPreferenceText(I),FLinearColor::White,X+Side+8.f,RY+5.f,GM->IsOpeningArabic()&&GM->ArabicSubtitleFont?GM->ArabicSubtitleFont.Get():Small);
   DrawText(TEXT("-"),FLinearColor::White,X+Side*.4f,RY+5.f,Small);
   DrawText(TEXT("+"),FLinearColor::White,X+W-Side*.6f,RY+5.f,Small);
   AddHitBox(FVector2D(X,RY),FVector2D(Side,RowH-3.f),FName(*FString::Printf(TEXT("PrefMinus%d"),I)),true);
   AddHitBox(FVector2D(X+W-Side,RY),FVector2D(Side,RowH-3.f),FName(*FString::Printf(TEXT("PrefPlus%d"),I)),true);
  }
  const float BY=Top+CrossingOpeningSettings::Count*RowH,BW=(W-8.f)*.5f;
  DrawRect(FLinearColor(.18f,.24f,.30f),X,BY,BW,RowH-3.f);
  DrawRect(FLinearColor(.12f,.30f,.24f),X+BW+8.f,BY,BW,RowH-3.f);
  DrawText(TEXT("Reset [R / Y]"),FLinearColor::White,X+6.f,BY+5.f,Small);
  DrawText(TEXT("Close [Esc / B]"),FLinearColor::White,X+BW+14.f,BY+5.f,Small);
  AddHitBox(FVector2D(X,BY),FVector2D(BW,RowH-3.f),TEXT("OpeningPrefsReset"),true);
  AddHitBox(FVector2D(X+BW+8.f,BY),FVector2D(BW,RowH-3.f),TEXT("OpeningPrefsToggle"),true);
  DrawText(GM->GetOpeningPreferencesStatus(),FLinearColor::Yellow,X,BY+RowH+5.f,Small);
  return;
 }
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
 // Region discovery is derived from the committed story route; no extra save fields.
 const int StageId=static_cast<int>(GM->GetStage());
 const auto* Pawn=PlayerOwner?PlayerOwner->GetPawn():nullptr;
 const FVector Relative=Pawn?Pawn->GetActorLocation()-GM->GetOpeningMapOrigin():FVector::ZeroVector;
 const auto PlayerPoint=CrossingOpeningMap::Point{Relative.X,Relative.Y};
 auto* MapFont=GEngine?GEngine->GetSmallFont():nullptr;
 const FLinearColor KnownColor(.38f,.63f,.74f),LockedColor(.30f,.33f,.37f),GoalColor(1.f,.78f,.26f),PlayerColor(.38f,1.f,.57f),PinColor(.85f,.48f,1.f);
 auto DrawMap=[&](float MX,float MY,float MW,float MH,bool Full){
  using namespace CrossingOpeningMap;
  const Point Center=Full?Point{5400,0}:PlayerPoint;
  const double HalfX=Full?6500.0:1200.0,HalfY=Full?1600.0:900.0;
  auto Pos=[&](Point P){const auto Q=Project(P,Center,HalfX,HalfY);return FVector2D(MX+6.f+Q.x*(MW-12.f),MY+6.f+Q.y*(MH-12.f));};
  DrawRect(FLinearColor(.025f,.05f,.075f,.96f),MX,MY,MW,MH);
  for(int I=1;I<4;++I){
   DrawLine(MX+MW*I/4,MY,MX+MW*I/4,MY+MH,FLinearColor(.12f,.19f,.24f),1.f);
   DrawLine(MX,MY+MH*I/4,MX+MW,MY+MH*I/4,FLinearColor(.12f,.19f,.24f),1.f);
  }
  for(int I=0;I<RegionCount;++I){
   const bool bKnown=Known(StageId,I),bGoal=I==Objective(StageId),bPin=I==GM->GetOpeningPinnedRegion();
   if(!Full&&!bKnown&&!bGoal)continue;
   const auto& P=Regions[I].anchor;
   if(!Full&&!bGoal&&!bPin&&(FMath::Abs(P.x-Center.x)>HalfX||FMath::Abs(P.y-Center.y)>HalfY))continue;
   const auto V=Pos(P);
   const auto Tint=bPin?PinColor:bGoal?GoalColor:bKnown?KnownColor:LockedColor;
   DrawRect(Tint,V.X-4,V.Y-4,8,8);
   if(Full)DrawText(FString::FromInt(I+1),Tint,V.X-4,V.Y+6,MapFont);
  }
  if(Pawn){
   const auto V=Pos(PlayerPoint);
   const double Yaw=FMath::DegreesToRadians(Pawn->GetActorRotation().Yaw);
   DrawRect(PlayerColor,V.X-3,V.Y-3,6,6);
   DrawLine(V.X,V.Y,V.X+FMath::Cos(Yaw)*12,V.Y-FMath::Sin(Yaw)*12,PlayerColor,2.f);
  }
 };
 if(GM->IsOpeningInventoryOpen()){
  DrawRect(FLinearColor(.02f,.035f,.055f,.99f),0,0,Canvas->ClipX,Canvas->ClipY);
  DrawText(TEXT("INVENTORY | I / Esc to close"),FLinearColor::White,X,10.f,MapFont);
  const float Top=42.f,RowH=FMath::Min(47.f,(Canvas->ClipY-Top-40.f)/9.f),CW=(W-8.f)*.5f;
  for(int I=0;I<8;++I){
   const float BX=X+(I%2)*(CW+8.f),BY=Top+(I/2)*RowH;
   DrawRect(FLinearColor(.09f,.15f,.19f),BX,BY,CW,RowH-3.f);
   const FString Label=GM->GetOpeningItemText(I);
   DrawText(Label,FLinearColor::White,BX+4.f,BY+5.f,MapFont,FMath::Clamp(CW/180.f,.6f,1.f));
   if(I==0||I==1||I==3)AddHitBox(FVector2D(BX,BY),FVector2D(CW,RowH-3.f),FName(*FString::Printf(TEXT("OpeningItem%d"),I)),true);
  }
  const float BY=Top+4*RowH;
  DrawText(GM->GetOpeningExplorationText(),FLinearColor::Yellow,X,BY+3.f,MapFont);
  DrawText(GM->GetOpeningEnvironmentText(),FLinearColor(.8f,.9f,.75f),X,BY+RowH,MapFont,FMath::Clamp(W/550.f,.55f,1.f));
  DrawText(GM->GetOpeningBattleText(),FLinearColor::White,X,BY+2*RowH,MapFont,FMath::Clamp(W/440.f,.65f,1.f));
  const float BW=(W-12.f)/3.f,ButtonY=BY+3*RowH;
  const TCHAR* Labels[]={TEXT("Attack [A]"),TEXT("Guard [G]"),TEXT("Close")};
  const FName Keys[]={TEXT("OpeningBattleAttack"),TEXT("OpeningBattleGuard"),TEXT("OpeningInventoryToggle")};
  for(int I=0;I<3;++I){
   const float BX=X+I*(BW+6.f);
   DrawRect(FLinearColor(.14f,.22f,.28f),BX,ButtonY,BW,RowH-3.f);
   DrawText(Labels[I],FLinearColor::White,BX+4.f,ButtonY+5.f,MapFont,FMath::Clamp(BW/100.f,.6f,1.f));
   AddHitBox(FVector2D(BX,ButtonY),FVector2D(BW,RowH-3.f),Keys[I],true);
  }
  DrawText(TEXT("Items: click to use | 1 Water / 2 Bread / 3 Ration"),FLinearColor(.7f,.8f,.85f),X,ButtonY+RowH+3.f,MapFont,FMath::Clamp(W/400.f,.6f,1.f));
  return;
 }
 if(GM->IsOpeningNeedsOpen()){
  DrawRect(FLinearColor(.02f,.035f,.055f,.99f),0,0,Canvas->ClipX,Canvas->ClipY);
  DrawText(TEXT("KHALED | NEEDS [N]"),FLinearColor::White,X,12.f,MapFont);
  const float Top=45.f,RowH=FMath::Min(55.f,(Canvas->ClipY-Top-35.f)/7.f);
  const TCHAR* Names[]={TEXT("Hunger"),TEXT("Fatigue"),TEXT("Stress"),TEXT("Restroom need")};
  for(int I=0;I<4;++I){
   const float RY=Top+I*RowH,R=GM->GetOpeningNeedRatio(I);
   DrawText(FString::Printf(TEXT("%s: %d/100"),Names[I],FMath::RoundToInt(R*100.f)),FLinearColor::White,X,RY,MapFont);
   const FLinearColor Tint=R>=.75f?FLinearColor(.90f,.45f,.20f):FLinearColor(.38f,.72f,.88f);
   DrawRect(FLinearColor(.16f,.20f,.25f),X,RY+18.f,W,8.f);
   DrawRect(Tint,X,RY+18.f,W*R,8.f);
  }
  const float BY=Top+4*RowH,BW=(W-18.f)/4.f;
  DrawText(GM->GetOpeningNeedsText(),FLinearColor::Yellow,X,BY,MapFont,FMath::Clamp(W/580.f,.6f,1.f));
  DrawText(TEXT("Water: once in farm/canal. Rest reduces fatigue and stress."),FLinearColor(.70f,.76f,.83f),X,BY+18.f,MapFont,FMath::Clamp(W/580.f,.6f,1.f));
  const float ButtonsY=BY+RowH+8.f;
  const TCHAR* Labels[]={TEXT("Water"),TEXT("Rest"),TEXT("Bag [I/X]"),TEXT("Close")};
  const FName Keys[]={TEXT("OpeningDrink"),TEXT("OpeningRest"),TEXT("OpeningInventoryToggle"),TEXT("OpeningNeedsToggle")};
  for(int I=0;I<4;++I){
   const float BX=X+I*(BW+6.f);
   DrawRect(FLinearColor(.14f,.22f,.28f),BX,ButtonsY,BW,RowH-3.f);
   DrawText(Labels[I],FLinearColor::White,BX+4.f,ButtonsY+5.f,MapFont,FMath::Clamp(BW/100.f,.65f,1.f));
   AddHitBox(FVector2D(BX,ButtonsY),FVector2D(BW,RowH-3.f),Keys[I],true);
  }
  return;
 }
 if(GM->IsOpeningHistoryOpen()){
  using namespace CrossingOpeningHistory;
  const float GW=W/6.f,GH=(Canvas->ClipY*.50f)/5.f,Top=50.f,NW=GW*.88f,NH=FMath::Min(34.f,GH*.76f);
  const auto NodePos=[&](int N){return FVector2D(X+GW*(Nodes[N].column+.5f),Top+GH*(Nodes[N].row+.5f));};
  const auto Tint=[&](Status S){
   switch(S){
   case Status::Current:return FLinearColor(1.f,.78f,.26f);
   case Status::Visited:return FLinearColor(.32f,.82f,.66f);
   case Status::Available:return FLinearColor(.38f,.68f,.92f);
   case Status::Alternative:return FLinearColor(.45f,.47f,.52f);
   default:return FLinearColor(.20f,.24f,.29f);
   }
  };
  DrawRect(FLinearColor(.02f,.035f,.055f,.99f),0,0,Canvas->ClipX,Canvas->ClipY);
  DrawText(TEXT("DECISION HISTORY | J / Back"),FLinearColor::White,X,12.f,MapFont);
  const float CW=Canvas->ClipX*.18f,CX=Canvas->ClipX-CW-8.f;
  DrawRect(FLinearColor(.18f,.25f,.32f),CX,5.f,CW,30.f);
  DrawText(TEXT("Close"),FLinearColor::White,CX+5.f,12.f,MapFont);
  AddHitBox(FVector2D(CX,5.f),FVector2D(CW,30.f),TEXT("OpeningHistoryToggle"),true);
  for(int N=1;N<Count;++N){
   const auto S=State(StageId,N);if(S==Status::Hidden)continue;
   const auto A=NodePos(Nodes[N].parent),B=NodePos(N);
   DrawLine(A.X+NW*.5f,A.Y,B.X-NW*.5f,B.Y,Tint(S),2.f);
  }
  for(int N=0;N<Count;++N){
   const auto S=State(StageId,N);if(S==Status::Hidden)continue;
   const auto P=NodePos(N);const auto Color=Tint(S);const bool Seen=Visited(StageId,N);
   DrawRect(FLinearColor(.08f,.14f,.19f),P.X-NW*.5f,P.Y-NH*.5f,NW,NH);
   if(GM->GetOpeningHistorySelection()==N)DrawRect(Color,P.X-NW*.5f,P.Y-NH*.5f,NW,3.f);
   const FString Label=Seen?FString(UTF8_TO_TCHAR(Nodes[N].label)):S==Status::Available?FString(TEXT("Open choice")):FString(TEXT("Not taken"));
   DrawText(Label,Color,P.X-NW*.5f+3.f,P.Y-NH*.5f+5.f,MapFont,FMath::Clamp(GW/105.f,.50f,1.f));
   if(Seen)AddHitBox(FVector2D(P.X-NW*.5f,P.Y-NH*.5f),FVector2D(NW,NH),FName(*FString::Printf(TEXT("OpeningHistoryNode%d"),N)),true);
  }
  const float DY=Top+GH*5.f+12.f;
  DrawText(TEXT("Gold: current | Green: visited | Blue: available | Gray: not taken"),FLinearColor::White,X,DY,MapFont);
  DrawText(GM->GetOpeningHistoryDetail(),FLinearColor(.4f,.85f,.7f),X,DY+23.f,MapFont);
  DrawText(GM->GetOpeningHistoryEvidence(),FLinearColor::White,X,DY+46.f,MapFont);
  DrawText(TEXT("Review only: click visited nodes or use Left/Right. Progress unchanged."),FLinearColor(.70f,.75f,.82f),X,DY+69.f,MapFont);
  return;
 }
 if(GM->IsOpeningMapOpen()){
  using namespace CrossingOpeningMap;
  DrawRect(FLinearColor(.02f,.035f,.055f,.99f),0,0,Canvas->ClipX,Canvas->ClipY);
  const float MX=X,MW=W,MY=42.f,MH=Canvas->ClipY*.28f;
  DrawText(TEXT("WORLD MAP | M to close"),FLinearColor::White,X,12.f,MapFont);
  const float CloseW=Canvas->ClipX*.20f;
  DrawRect(FLinearColor(.18f,.25f,.32f),Canvas->ClipX-CloseW-8.f,5.f,CloseW,30.f);
  DrawText(TEXT("Close"),FLinearColor::White,Canvas->ClipX-CloseW,12.f,MapFont);
  AddHitBox(FVector2D(Canvas->ClipX-CloseW-8.f,5.f),FVector2D(CloseW,30.f),TEXT("OpeningMapToggle"),true);
  DrawMap(MX,MY,MW,MH,true);
  const float ListY=MY+MH+12.f,RowH=FMath::Min(38.f,(Canvas->ClipY-ListY-16.f)/7.f);
  DrawText(TEXT("Green: Khaled | Gold: objective | Purple: pin"),FLinearColor::White,X,ListY,MapFont);
  for(int I=0;I<RegionCount;++I){
   const float RY=ListY+(I+1)*RowH;
   const bool bKnown=Known(StageId,I),bGoal=I==Objective(StageId),bPin=I==GM->GetOpeningPinnedRegion(),bCanPin=CanPin(StageId,I);
   const auto Tint=bPin?PinColor:bGoal?GoalColor:bKnown?KnownColor:LockedColor;
   DrawRect(FLinearColor(.09f,.14f,.19f),X,RY,W,RowH-2.f);
   const FString Name=FString::Printf(TEXT("%d. %s | %s%s"),I+1,UTF8_TO_TCHAR(Regions[I].name),bKnown?TEXT("Discovered"):bGoal?TEXT("Objective"):TEXT("Undiscovered"),bPin?TEXT(" | Pinned"):bCanPin?TEXT(" | Pin"):TEXT(""));
   DrawText(Name,Tint,X+5.f,RY+3.f,MapFont);
   if(bCanPin)AddHitBox(FVector2D(X,RY),FVector2D(W,RowH-2.f),FName(*FString::Printf(TEXT("OpeningMapRegion%d"),I)),true);
  }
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
 const float SettingsX=Canvas->ClipX*.39f,SettingsW=Canvas->ClipX*.27f;
 DrawRect(FLinearColor(.12f,.17f,.21f,.95f),SettingsX,6.f,SettingsW,28.f);
 DrawText(TEXT("Settings [F4]"),FLinearColor::White,SettingsX+5.f,12.f,Small);
 AddHitBox(FVector2D(SettingsX,6.f),FVector2D(SettingsW,28.f),TEXT("OpeningPrefsToggle"),true);
 const float NeedsX=Canvas->ClipX*.665f,NeedsW=Canvas->ClipX*.09f;
 DrawRect(FLinearColor(.12f,.17f,.21f,.95f),NeedsX,6.f,NeedsW,28.f);
 DrawText(TEXT("Needs"),FLinearColor::White,NeedsX+2.f,12.f,Small,FMath::Clamp(NeedsW/52.f,.55f,1.f));
 AddHitBox(FVector2D(NeedsX,6.f),FVector2D(NeedsW,28.f),TEXT("OpeningNeedsToggle"),true);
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
 const float MapW=Canvas->ClipX*.23f,MapX=Canvas->ClipX-MapW-8.f;
 const float MapY=40.f,MapH=FMath::Clamp(Canvas->ClipY*.13f,38.f,100.f);
 DrawRect(FLinearColor(.12f,.17f,.21f,.95f),X,6.f,Canvas->ClipX*.18f,28.f);
 DrawText(TEXT("Map [M]"),FLinearColor::White,X+5.f,12.f,Small);
 AddHitBox(FVector2D(X,6.f),FVector2D(Canvas->ClipX*.18f,28.f),TEXT("OpeningMapToggle"),true);
 const float HistoryX=Canvas->ClipX*.235f,HistoryW=Canvas->ClipX*.145f;
 DrawRect(FLinearColor(.12f,.17f,.21f,.95f),HistoryX,6.f,HistoryW,28.f);
 DrawText(TEXT("Log [J]"),FLinearColor::White,HistoryX+4.f,12.f,Small);
 AddHitBox(FVector2D(HistoryX,6.f),FVector2D(HistoryW,28.f),TEXT("OpeningHistoryToggle"),true);
 DrawRect(FLinearColor(.02f,.03f,.04f,.88f),X-8,48.f,W,92.f);
 DrawText(GM->GetOpeningAudioText()+TEXT(" | F7 Mute / F10 Replay voice"),FLinearColor(.7f,.85f,1.f),X,118.f,Small);
 DrawText(GM->GetOpeningStreamingText()+TEXT(" | ")+GM->GetOpeningExplorationText()+TEXT(" | Bag [I]"),FLinearColor(.7f,.85f,1.f),X,163.f,Small,FMath::Clamp(W/650.f,.6f,1.f));
 const FString Interaction=GM->GetOpeningInteractionPrompt();
 const FString ActionStatus=GM->GetOpeningActionText();
 if(!Interaction.IsEmpty()){
  const float AY=Canvas->ClipY-29.f,BW=W*.30f;
  DrawRect(FLinearColor(.035f,.06f,.08f,.96f),X,AY,W,29.f);
  DrawText(GM->GetOpeningEnvironmentText(),FLinearColor(.85f,.9f,.72f),X+3.f,AY+5.f,Small,FMath::Clamp((W-BW)/440.f,.5f,1.f));
  DrawRect(FLinearColor(.19f,.30f,.23f),X+W-BW,AY+2.f,BW-3.f,25.f);
  DrawText(Interaction,FLinearColor::White,X+W-BW+3.f,AY+6.f,Small,FMath::Clamp(BW/200.f,.55f,1.f));
  AddHitBox(FVector2D(X+W-BW,AY+2.f),FVector2D(BW-3.f,25.f),TEXT("OpeningEnvironmentInteract"),true);
 }else if(!ActionStatus.IsEmpty()){
  const bool bArena=GM->GetStage()==ECrossingOpeningStage::Desert;
  const float AY=Canvas->ClipY-27.f,SW=W*.46f,AW=(W-SW-5.f)/(bArena?4.f:1.f);
  DrawRect(FLinearColor(.035f,.06f,.08f,.96f),X,AY,W,27.f);
  DrawText(ActionStatus,FLinearColor(.78f,.88f,1.f),X+3.f,AY+5.f,Small,FMath::Clamp(SW/340.f,.55f,1.f));
  const TCHAR* ArenaLabels[]={TEXT("Start"),TEXT("Attack"),TEXT("Guard"),TEXT("Dodge")};
  const FName ArenaKeys[]={TEXT("OpeningArenaStart"),TEXT("OpeningArenaAttack"),TEXT("OpeningArenaGuard"),TEXT("OpeningArenaDodge")};
  for(int I=0;I<(bArena?4:1);++I){
   const float AX=X+SW+I*AW;
   DrawRect(FLinearColor(.16f,.22f,.30f),AX,AY+2.f,AW-3.f,23.f);
   DrawText(bArena?ArenaLabels[I]:TEXT("Climb / Vault [H]"),FLinearColor::White,AX+4.f,AY+5.f,Small,FMath::Clamp(AW/75.f,.55f,1.f));
   AddHitBox(FVector2D(AX,AY+2.f),FVector2D(AW-3.f,23.f),bArena?ArenaKeys[I]:FName(TEXT("OpeningTraversal")),true);
  }
 }
 const float PowerY=185.f,PowerW=W*.65f,PowerButtonW=(W-PowerW-12.f)*.5f;
 DrawRect(FLinearColor(.035f,.06f,.08f,.94f),X,PowerY,W,48.f);
 DrawText(GM->GetOpeningAbilityText(),FLinearColor(.65f,.85f,1.f),X+4.f,PowerY+2.f,Small);
 DrawRect(FLinearColor(.20f,.23f,.28f),X+4.f,PowerY+19.f,PowerW-8.f,5.f);
 DrawRect(FLinearColor(.30f,.72f,1.f),X+4.f,PowerY+19.f,(PowerW-8.f)*GM->GetOpeningEnergyRatio(),5.f);
 DrawText(GM->GetOpeningChallengeText(),FLinearColor::Yellow,X+4.f,PowerY+27.f,Small);
 const float PBX=X+PowerW+4.f;
 DrawRect(GM->IsOpeningAbilityActive()?FLinearColor(.25f,.34f,.58f):FLinearColor(.12f,.20f,.30f),PBX,PowerY+5.f,PowerButtonW,37.f);
 DrawRect(FLinearColor(.12f,.23f,.20f),PBX+PowerButtonW+4.f,PowerY+5.f,PowerButtonW,37.f);
 DrawText(TEXT("Power [Q]"),FLinearColor::White,PBX+3.f,PowerY+14.f,Small);
 DrawText(TEXT("Trial [T]"),FLinearColor::White,PBX+PowerButtonW+7.f,PowerY+14.f,Small);
 AddHitBox(FVector2D(PBX,PowerY+5.f),FVector2D(PowerButtonW,37.f),TEXT("OpeningAbility"),true);
 AddHitBox(FVector2D(PBX+PowerButtonW+4.f,PowerY+5.f),FVector2D(PowerButtonW,37.f),TEXT("OpeningChallenge"),true);
 DrawText(GM->GetOpeningClockText()+TEXT(" | ")+GM->GetOpeningWeatherText()+TEXT(" | F5/F9 Save/Load | F6 Rain detail"),FLinearColor::Yellow,X,96.f,Small);
 DrawText(GM->GetOpeningQuestText(),FLinearColor::White,X,54.f,Small);
 DrawText(GM->GetOpeningEventText(),FLinearColor(.7f,.85f,1.f),X,75.f,Small);
 DrawMap(MapX,MapY,MapW,MapH,false);
 AddHitBox(FVector2D(MapX,MapY),FVector2D(MapW,MapH),TEXT("OpeningMapToggle"),true);
 FVector Waypoint;
 if(PlayerOwner&&Pawn&&GM->GetOpeningWaypoint(Waypoint)){
  const FVector Delta=Waypoint-Pawn->GetActorLocation();
  const FVector Local=PlayerOwner->GetControlRotation().UnrotateVector(Delta);
  const TCHAR* Direction=Local.X<0?TEXT("behind"):FMath::Abs(Local.Y)<FMath::Abs(Local.X)*.4?TEXT("ahead"):Local.Y<0?TEXT("left"):TEXT("right");
  DrawText(FString::Printf(TEXT("Pin: %.1f m | %s"),Delta.Size2D()/100.0,Direction),PinColor,X,142.f,Small);
 }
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
  if(BoxName==TEXT("OpeningPrefsToggle"))GM->ToggleOpeningSettings();
  else if(BoxName==TEXT("OpeningPrefsReset")&&GM->IsOpeningSettingsOpen())GM->ResetOpeningPreferences();
  else if(GM->IsOpeningSettingsOpen()){
   const FString Name=BoxName.ToString();const bool bPlus=Name.StartsWith(TEXT("PrefPlus"));const bool bMinus=Name.StartsWith(TEXT("PrefMinus"));
   if(bPlus||bMinus){const FString Index=Name.RightChop(bPlus?8:9);if(Index.IsNumeric())GM->ChangeOpeningPreference(FCString::Atoi(*Index),bPlus?1:-1);}
  }
  else if(BoxName==TEXT("OpeningInventoryToggle"))GM->ToggleOpeningInventory();
  else if(GM->IsOpeningInventoryOpen()){
   if(BoxName==TEXT("OpeningBattleAttack"))GM->OpeningBattleAction(false);
   else if(BoxName==TEXT("OpeningBattleGuard"))GM->OpeningBattleAction(true);
   else {const FString Name=BoxName.ToString();if(Name.StartsWith(TEXT("OpeningItem"))){const FString Index=Name.RightChop(11);if(Index.IsNumeric())GM->UseOpeningItem(FCString::Atoi(*Index));}}
  }
  else if(BoxName==TEXT("OpeningNeedsToggle"))GM->ToggleOpeningNeeds();
  else if(GM->IsOpeningNeedsOpen()){
   if(BoxName==TEXT("OpeningDrink"))GM->DrinkOpeningWater();
   else if(BoxName==TEXT("OpeningRest"))GM->RestOpening();
  }
  else if(BoxName==TEXT("OpeningHistoryToggle"))GM->ToggleOpeningHistory();
  else if(GM->IsOpeningHistoryOpen()){
   const FString Name=BoxName.ToString();if(Name.StartsWith(TEXT("OpeningHistoryNode"))){const FString Index=Name.RightChop(18);if(Index.IsNumeric())GM->InspectOpeningHistory(FCString::Atoi(*Index));}
  }
  else if(BoxName==TEXT("OpeningEnvironmentInteract"))GM->InteractOpeningEnvironment();
  else if(BoxName==TEXT("OpeningArenaStart"))GM->StartOpeningArena();
  else if(BoxName==TEXT("OpeningArenaAttack"))GM->OpeningArenaAttack();
  else if(BoxName==TEXT("OpeningArenaGuard"))GM->OpeningArenaGuard();
  else if(BoxName==TEXT("OpeningArenaDodge"))GM->OpeningArenaDodge();
  else if(BoxName==TEXT("OpeningTraversal"))GM->StartOpeningTraversal();
  else if(BoxName==TEXT("OpeningAbility"))GM->ActivateOpeningAbility();
  else if(BoxName==TEXT("OpeningChallenge"))GM->StartOpeningChallenge();
  else if(BoxName==TEXT("OpeningMapToggle"))GM->ToggleOpeningMap();
  else if(BoxName.ToString().StartsWith(TEXT("OpeningMapRegion"))){const FString Index=BoxName.ToString().RightChop(16);if(Index.IsNumeric())GM->PinOpeningRegion(FCString::Atoi(*Index));}
  else if(BoxName==TEXT("OpeningSkipCinematic"))GM->SkipOpeningCinematic();
  else if(BoxName==TEXT("OpeningLanguage"))GM->ToggleOpeningLanguage();
  else if(BoxName==TEXT("OpeningContinue"))GM->ContinueOpening();
  else if(BoxName==TEXT("OpeningNew"))GM->NewOpening();
  else if(BoxName==TEXT("OpeningOptional"))GM->ChooseOptionalDialogue();
  else if(BoxName==TEXT("Opening0"))GM->ChooseOpening(0);
  else if(BoxName==TEXT("Opening1"))GM->ChooseOpening(1);
 }
}
