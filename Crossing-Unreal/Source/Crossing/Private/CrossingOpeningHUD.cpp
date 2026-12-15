#include "CrossingOpeningHUD.h"
#include "CrossingOpeningGameMode.h"
#include "Engine/Canvas.h"
#include "Engine/Engine.h"
#include "Engine/World.h"
void ACrossingOpeningHUD::DrawHUD(){
 Super::DrawHUD();
 if(!Canvas||!GetWorld())return;
 const auto* GM=GetWorld()->GetAuthGameMode<ACrossingOpeningGameMode>();if(!GM)return;
 const float X=Canvas->ClipX*.05f,Y=Canvas->ClipY*.72f;
 DrawRect(FLinearColor(.02f,.03f,.04f,.93f),X-10,Y-10,Canvas->ClipX*.90f,Canvas->ClipY*.25f);
 auto* Font=GEngine?GEngine->GetMediumFont():nullptr;
 DrawText(TEXT("CROSSING | Opening greybox"),FLinearColor::Yellow,X,Y,Font);
 FString Line,Choice;
 switch(GM->GetStage()){
 case ECrossingOpeningStage::Farm:Line=TEXT("Khaled sees a strange light coming from the canal.");Choice=TEXT("1 Approach the canal  |  2 Go home");break;
 case ECrossingOpeningStage::Canal:Line=TEXT("His reflection appears in the water. A hand pulls him in.");Choice=TEXT("1 Continue through the crossing [cinematic pending]");break;
 case ECrossingOpeningStage::Desert:Line=TEXT("Khaled wakes in a desert. Vast city walls stand in the distance.");Choice=TEXT("Explore the desert | End of this prototype slice");break;
 case ECrossingOpeningStage::HomeEnd:Line=TEXT("Khaled returns home. This journey ends.");Choice=TEXT("1 Restart the opening");break;
 }
 DrawText(Line,FLinearColor::White,X,Y+32,Font);
 DrawText(Choice,FLinearColor::White,X,Y+66,Font);
}
