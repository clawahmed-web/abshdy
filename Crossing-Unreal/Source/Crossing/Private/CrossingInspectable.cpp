#include "CrossingInspectable.h"
#include "CrossingNarrative.h"
#include "Components/SceneComponent.h"
#include "Components/TextRenderComponent.h"
#include "Engine/GameInstance.h"
ACrossingInspectable::ACrossingInspectable(){
 RootComponent=CreateDefaultSubobject<USceneComponent>(TEXT("Root"));
 Marker=CreateDefaultSubobject<UTextRenderComponent>(TEXT("Marker"));
 Marker->SetupAttachment(RootComponent);Marker->SetRelativeLocation(FVector(0,0,70));
 Marker->SetHorizontalAlignment(EHTA_Center);Marker->SetWorldSize(22.f);
 Marker->SetTextRenderColor(FColor(130,215,255));
}
void ACrossingInspectable::BeginPlay(){Super::BeginPlay();Marker->SetText(Label);}
bool ACrossingInspectable::CanInspect(const AActor* Viewer)const{
 return IsRelevant(Viewer)&&FVector::DistSquared(Viewer->GetActorLocation(),GetActorLocation())<=FMath::Square(Range);
}
bool ACrossingInspectable::IsRelevant(const AActor* Viewer)const{
 if(!IsValid(Viewer)||Viewer->GetWorld()!=GetWorld())return false;
 if(SceneId.IsNone())return true;
 auto* GI=GetGameInstance();auto* Story=GI?GI->GetSubsystem<UCrossingNarrative>():nullptr;
 return Story&&(Story->GetCurrentNode().Scene==SceneId||Story->GetCurrentNode().bEnding);
}
FText ACrossingInspectable::Inspect(AActor* Viewer){
 if(!CanInspect(Viewer))return FText::GetEmpty();
 OnInspected(Viewer);return Description;
}
