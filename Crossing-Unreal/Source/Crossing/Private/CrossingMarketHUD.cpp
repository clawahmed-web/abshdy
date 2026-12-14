#include "CrossingMarketHUD.h"
#include "MarketStory.h"
#include "Engine/Canvas.h"
#include "Engine/Engine.h"
#include "Engine/GameInstance.h"
void ACrossingMarketHUD::DrawHUD(){
 Super::DrawHUD();
 if(!Canvas||!GetGameInstance())return;
 auto* S=GetGameInstance()->GetSubsystem<UMarketStory>();
 if(!S)return;
 FString Line;
 switch(S->GetStage()){
 case EMarketStage::Arrival: Line=TEXT("Approach the market dispute. E / X to observe.");break;
 case EMarketStage::Decision: Line=TEXT("1 / D-Pad Left: Intervene     2 / D-Pad Right: Walk away");break;
 case EMarketStage::MeetYemen: Line=TEXT("Yemen: You did not have to help. Who are you?");break;
 case EMarketStage::MeetAseel: Line=TEXT("Aseel: You chose to walk away. Follow me.");break;
 }
 const float X=Canvas->ClipX*0.05f,Y=Canvas->ClipY*0.83f;
 DrawRect(FLinearColor(0.015f,0.02f,0.03f,0.85f),X-12,Y-12,Canvas->ClipX*0.9f,52);
 DrawText(Line,FLinearColor::White,X,Y,GEngine?GEngine->GetMediumFont():nullptr,1.0f,false);
}
