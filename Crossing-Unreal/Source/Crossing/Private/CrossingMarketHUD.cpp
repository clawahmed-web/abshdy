#include "CrossingMarketHUD.h"
#include "CrossingNarrative.h"
#include "Engine/Canvas.h"
#include "Engine/Engine.h"
#include "Engine/GameInstance.h"
void ACrossingMarketHUD::DrawHUD(){
 Super::DrawHUD();
 if(!Canvas||!GetGameInstance())return;
 auto* S=GetGameInstance()->GetSubsystem<UCrossingNarrative>();
 if(!S)return;
 const auto N=S->GetCurrentNode();
 const auto Choices=S->GetChoices();
 const float X=Canvas->ClipX*.04f, Y=Canvas->ClipY*.64f;
 auto* Font=GEngine?GEngine->GetMediumFont():nullptr;
 DrawRect(FLinearColor(.015f,.02f,.03f,.88f),X-8,Y-8,Canvas->ClipX*.92f,Canvas->ClipY*.34f);
 DrawText(FString::Printf(TEXT("Chapter %d | %s"),N.Chapter,*N.Speaker.ToString()),FLinearColor(.9f,.75f,.45f),X,Y,Font);
 DrawText(N.Line.ToString(),FLinearColor::White,X,Y+26,Font);
 if(N.Id==TEXT("arrival"))DrawText(TEXT("Approach the market dispute and press E / X."),FLinearColor::White,X,Y+55,Font);
 else if(N.bEnding)DrawText(TEXT("END OF STORY"),FLinearColor(.9f,.75f,.45f),X,Y+55,Font);
 else for(int32 I=0;I<Choices.Num();++I)DrawText(FString::Printf(TEXT("%d. %s"),I+1,*Choices[I].Label.ToString()),FLinearColor::White,X,Y+55+I*22,Font);
}
