#include "CrossingPlayerController.h"
#include "CrossingNarrative.h"
#include "Engine/GameInstance.h"
#include "Engine/Engine.h"
#include "GameFramework/GameUserSettings.h"
#include "Components/InputComponent.h"
ACrossingPlayerController::ACrossingPlayerController(){
 bEnableClickEvents=true;
 bEnableTouchEvents=true;
 bShowMouseCursor=false;
}
void ACrossingPlayerController::SetupInputComponent(){
 Super::SetupInputComponent();
 if(InputComponent){
  InputComponent->BindAction("LargeText",IE_Pressed,this,&ACrossingPlayerController::ToggleLargeText);
  InputComponent->BindAction("PerformancePreset",IE_Pressed,this,&ACrossingPlayerController::CyclePerformancePreset);
 }
}
void ACrossingPlayerController::PlayerTick(float DeltaTime){
 Super::PlayerTick(DeltaTime);
 if(!IsLocalController()||!GetGameInstance())return;
 auto* Story=GetGameInstance()->GetSubsystem<UCrossingNarrative>();
 if(!Story)return;
 const auto Node=Story->GetCurrentNode();
 const bool bWanted=Node.Id!=TEXT("arrival")&&!Node.Id.IsNone();
 if(bWanted!=bChoiceCursor){
  bChoiceCursor=bWanted;
  bShowMouseCursor=bWanted;
  if(bWanted){
   FInputModeGameAndUI Mode;Mode.SetHideCursorDuringCapture(false);SetInputMode(Mode);
  }else{
   FInputModeGameOnly Mode;SetInputMode(Mode);
  }
 }
}
void ACrossingPlayerController::ToggleLargeText(){bLargeText=!bLargeText;}
void ACrossingPlayerController::CyclePerformancePreset(){
 if(!GEngine)return;
 auto* Settings=GEngine->GetGameUserSettings();if(!Settings)return;
 PerformancePreset=(PerformancePreset+1)%3;
 // Low, medium, high; do not change display resolution or fullscreen.
 Settings->SetOverallScalabilityLevel(PerformancePreset);
 Settings->SetFrameRateLimit(PerformancePreset==0?30.f:60.f);
 Settings->ApplyNonResolutionSettings();
 Settings->SaveSettings();
}
