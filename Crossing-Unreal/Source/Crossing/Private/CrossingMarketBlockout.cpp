#include "CrossingMarketBlockout.h"
#include "MarketEncounter.h"
#include "CrossingNPC.h"
#include "Kismet/GameplayStatics.h"
#include "CrossingSceneAnchor.h"
#include "CrossingSceneRouter.h"
#include "EngineUtils.h"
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
ACrossingNPC* ACrossingMarketBlockout::Person(const FVector& Position,const FString& Label){
 const FTransform Transform(GetActorRotation()+FRotator(0,180,0),GetActorTransform().TransformPosition(Position-FVector(0,0,40)));
 auto* NPC=GetWorld()->SpawnActorDeferred<ACrossingNPC>(ACrossingNPC::StaticClass(),Transform,this,nullptr,ESpawnActorCollisionHandlingMethod::AlwaysSpawn);
 if(!NPC)return nullptr;
 NPC->CharacterId=FName(*Label);
 UGameplayStatics::FinishSpawningActor(NPC,Transform);
 return NPC;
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
 auto* Yemen=Person(FVector(950,-110,-65),TEXT("Yemen"));
 auto* Aseel=Person(FVector(1040,110,-65),TEXT("Aseel"));
 auto* Merchant=Person(FVector(1080,-35,-65),TEXT("Merchant"));
 Piece(FVector(850,0,120),FVector(35,35,35),Sphere,false);
 Sign(FVector(850,0,195),TEXT("MARKET DISPUTE"),36.f);
 Sign(FVector(850,0,150),TEXT("Approach and press E / X"),24.f);
 FActorSpawnParameters Params;
 Params.Owner=this;
 Params.SpawnCollisionHandlingOverride=ESpawnActorCollisionHandlingMethod::AlwaysSpawn;
 Encounter=GetWorld()->SpawnActor<AMarketEncounter>(GetActorTransform().TransformPosition(FVector(850,0,0)),GetActorRotation(),Params);
 if(Encounter)Encounter->SetParticipants(Yemen,Aseel,Merchant);
 BuildStoryLocations();
}
void ACrossingMarketBlockout::Anchor(FName Id,const FVector& Position){
 for(TActorIterator<ACrossingSceneAnchor> It(GetWorld());It;++It) if(It->SceneId==Id)return;
 FActorSpawnParameters Params;
 Params.Owner=this;
 Params.SpawnCollisionHandlingOverride=ESpawnActorCollisionHandlingMethod::AlwaysSpawn;
 if(auto* A=GetWorld()->SpawnActor<ACrossingSceneAnchor>(GetActorTransform().TransformPosition(Position),GetActorRotation(),Params)) A->SceneId=Id;
}
void ACrossingMarketBlockout::BuildStoryLocations(){
 // Co-located temporary sets, not streamed or authored map packages.
 Anchor(TEXT("CityGate"),FVector(0,0,0));
 Anchor(TEXT("Market"),FVector(680,0,0));
 struct FSet {const TCHAR* Id; const TCHAR* Label; float X;};
 const FSet Sets[]={{TEXT("Square"),TEXT("CITY SQUARE"),2200.f},
 {TEXT("OldHouse"),TEXT("OLD HOUSE"),3600.f},
 {TEXT("Council"),TEXT("COUNCIL HALL"),5000.f},
 {TEXT("Cave"),TEXT("CAVE"),6400.f}};
 for(const FSet& Set:Sets){
  const FVector O(Set.X,0,0);
  Piece(O+FVector(0,0,-115),FVector(1000,900,20),Cube,true);
  Piece(O+FVector(430,0,55),FVector(40,900,320),Cube,true);
  for(float Side:{-1.f,1.f}) Piece(O+FVector(100,Side*430,55),FVector(700,40,320),Cube,true);
  Sign(O+FVector(365,0,235),Set.Label,45.f);
  Anchor(FName(Set.Id),O);
 }
 Person(FVector(2400,-120,-65),TEXT("Yemen"));
 Person(FVector(3800,120,-65),TEXT("Aseel"));
 Piece(FVector(3900,-180,-65),FVector(100,80,80),Cube,true);
 Person(FVector(5200,-120,-65),TEXT("Council"));
 Piece(FVector(5320,0,-50),FVector(100,260,110),Cube,true);
 Piece(FVector(6600,0,5),FVector(65,65,65),Sphere,false);
 Sign(FVector(6600,0,120),TEXT("THE GATE KEY"),30.f);
 // Respect an existing authored router.
 for(TActorIterator<ACrossingSceneRouter> It(GetWorld());It;++It)return;
 FActorSpawnParameters Params;
 Params.Owner=this;
 Params.SpawnCollisionHandlingOverride=ESpawnActorCollisionHandlingMethod::AlwaysSpawn;
 if(auto* Router=GetWorld()->SpawnActor<ACrossingSceneRouter>(GetActorLocation(),GetActorRotation(),Params)){
  Router->bTeleportPlayer=true;
  Router->RouteCurrentScene();
 }
}
