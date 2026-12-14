#pragma once
#include "CoreMinimal.h"
#include "GameFramework/HUD.h"
#include "CrossingMarketHUD.generated.h"
UCLASS()
class CROSSING_API ACrossingMarketHUD : public AHUD {
 GENERATED_BODY()
public:
 virtual void DrawHUD() override;
 virtual void NotifyHitBoxClick(FName BoxName) override;
private:
 void Button(FName Id,const FString& Label,float X,float Y,float W,float H,float Scale);
};
