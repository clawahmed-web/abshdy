#include "CrossingMarketBlockout.h"
#include "MarketEncounter.h"
#include "Components/SceneComponent.h"
#include "Components/StaticMeshComponent.h"
#include "Components/TextRenderComponent.h"
#include "Engine/StaticMesh.h"
#include "Engine/World.h"
#include "UObject/ConstructorHelpers.h"
ACrossingMarketBlockout::ACrossingMarketBlockout(){
 RootComponent=CreateDefaultSubobject<USceneComponent>(TEXT("Root"));
 static ConstructorHelpers::FObjectFinder<UStaticMesh> CubeAsset(TEXT("/Engine/BasicShapes/Cube.Cube"));
 static ConstructorHelpers::FObjectFinder<UStaticMesh> SphereAsset(TEXT("/Engine/BasicShapes/Sphere.Sphere"));
 Cube=CubeAsset.Object; Sphere=SphereAsset.Object;
 PrimaryActorTick.bCanEverTick=false;
}
void ACrossingMarketBlockout::Piece(const FVector& Position,const FVector& Size,UStaticMesh* Mesh,bool bSolid){
 if(!Mesh)return;
 auto* Part=NewObject<UStaticMeshComponent>(this);
 AddInstanceComponent(Part);
 Part->SetupAttachment(RootComponent);
 Part->SetStaticMesh(Mesh);
 Part->SetRelativeLocation(Position);
 Part->SetRelativeScale3D(Size/100.f);
 Part->SetCollisionProfileName(bSolid?TEXT("BlockAll"):TEXT("NoCollision"));
 Part->RegisterComponent();
}
void ACrossingMarketBlockout::Sign(const FVector& Position,const FString& Label,float Size){
 auto* Text=NewObject<UTextRenderComponent>(this);
 AddInstanceComponent(Text);
 Text->SetupAttachment(RootComponent);
 Text->SetRelativeLocation(Position);
 Text->SetRelativeRotation(FRotator(0,180,0));
 Text->SetHorizontalAlignment(EHTA_Center);
 Text->SetWorldSize(Size);
 Text->SetTextRenderColor(FColor(255,220,90));
 Text->SetText(FText::FromString(Label));
 Text->RegisterComponent();
}
void ACrossingMarketBlockout::Person(const FVector& Position,const FString& Label){
 // Temporary silhouettes only; replace with rigged human assets.
 Piece(Position+FVector(0,0,50),FVector(35,40,75),Cube,false);
 Piece(Position+FVector(0,0,105),FVector(30,30,30),Sphere,false);
 Piece(Position+FVector(0,-12,-2),FVector(20,18,45),Cube,false);
 Piece(Position+FVector(0,12,-2),FVector(20,18,45),Cube,false);
 Sign(Position+FVector(0,0,145),Label,24.f);
}
void ACrossingMarketBlockout::BeginPlay(){
 Super::BeginPlay();
 // Local X runs from the player spawn through the gate into the market.
 // Pawn origin is near capsule center; ground stays below its feet.
 Piece(FVector(550,0,-115),FVector(1700,1100,20),Cube,true);
 // City gate: columns and lintel with a clear central passage.
 for(float Y : {-220.f,220.f}) Piece(FVector(300,Y,65),FVector(90,100,320),Cube,true);
 Piece(FVector(300,0,250),FVector(90,540,60),Cube,true);
 Sign(FVector(245,0,305),TEXT("CITY GATE"),45.f);
 // Side stalls and open walking corridor.
 for(float Side : {-1.f,1.f}){
  for(float X : {570.f,880.f,1190.f}){
   const float Y=Side*340.f;
   Piece(FVector(X,Y,-45),FVector(210,130,100),Cube,true);
   for(float Offset : {-90.f,90.f}) Piece(FVector(X+Offset,Y,55),FVector(12,12,200),Cube,true);
   Piece(FVector(X,Y,165),FVector(240,170,20),Cube,true);
  }
 }
 Sign(FVector(470,0,170),TEXT("MARKET"),40.f);
 Person(FVector(950,-110,-65),TEXT("Yemen"));
 Person(FVector(1040,110,-65),TEXT("Aseel"));
 Person(FVector(1080,-35,-65),TEXT("Merchant"));
 Piece(FVector(850,0,120),FVector(35,35,35),Sphere,false);
 Sign(FVector(850,0,195),TEXT("MARKET DISPUTE"),36.f);
 Sign(FVector(850,0,150),TEXT("Approach and press E / X"),24.f);
 FActorSpawnParameters Params;
 Params.Owner=this;
 Params.SpawnCollisionHandlingOverride=ESpawnActorCollisionHandlingMethod::AlwaysSpawn;
 Encounter=GetWorld()->SpawnActor<AMarketEncounter>(GetActorTransform().TransformPosition(FVector(850,0,0)),GetActorRotation(),Params);
}
