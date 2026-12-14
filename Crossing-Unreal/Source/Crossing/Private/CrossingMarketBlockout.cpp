#include "CrossingMarketBlockout.h"
#include "CrossingPreviewCatalog.h"
#include "CrossingNarrative.h"
#include "GameFramework/Character.h"
#include "GameFramework/CharacterMovementComponent.h"
#include "GameFramework/Controller.h"
#include "Engine/GameInstance.h"
#include "MarketEncounter.h"
#include "CrossingNPC.h"
#include "CrossingInspectable.h"
#include "Kismet/GameplayStatics.h"
#include "CrossingSceneAnchor.h"
#include "CrossingSceneRouter.h"
#include "EngineUtils.h"
#include "Components/SceneComponent.h"
#include "Components/StaticMeshComponent.h"
#include "Components/TextRenderComponent.h"
#include "Engine/StaticMesh.h"
#include "Engine/World.h"
#include "Engine/DirectionalLight.h"
#include "Engine/SkyLight.h"
#include "Components/DirectionalLightComponent.h"
#include "Components/SkyLightComponent.h"
#include "Materials/MaterialInterface.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "UObject/ConstructorHelpers.h"
ACrossingMarketBlockout::ACrossingMarketBlockout(){
 RootComponent=CreateDefaultSubobject<USceneComponent>(TEXT("Root"));
 static ConstructorHelpers::FObjectFinder<UStaticMesh> CubeAsset(TEXT("/Engine/BasicShapes/Cube.Cube"));
 static ConstructorHelpers::FObjectFinder<UStaticMesh> SphereAsset(TEXT("/Engine/BasicShapes/Sphere.Sphere"));
 Cube=CubeAsset.Object; Sphere=SphereAsset.Object;
 static ConstructorHelpers::FObjectFinder<UMaterialInterface> MaterialAsset(TEXT("/Engine/BasicShapes/BasicShapeMaterial.BasicShapeMaterial"));
 BaseMaterial=MaterialAsset.Object;
 PrimaryActorTick.bCanEverTick=false;
}
UMaterialInstanceDynamic* ACrossingMarketBlockout::GetSurface(FName Surface){
 if(Surface.IsNone()||!BaseMaterial)return nullptr;
 if(auto* Cached=Palette.Find(Surface))return Cached->Get();
 FLinearColor Color(.48f,.39f,.27f);
 if(Surface==TEXT("Stone"))Color=FLinearColor(.58f,.48f,.34f);
 else if(Surface==TEXT("Sand"))Color=FLinearColor(.64f,.51f,.32f);
 else if(Surface==TEXT("Wood"))Color=FLinearColor(.25f,.12f,.06f);
 else if(Surface==TEXT("ClothRed"))Color=FLinearColor(.48f,.08f,.04f);
 else if(Surface==TEXT("ClothBlue"))Color=FLinearColor(.045f,.19f,.28f);
 else if(Surface==TEXT("ClothGreen"))Color=FLinearColor(.10f,.30f,.13f);
 else if(Surface==TEXT("Gold"))Color=FLinearColor(.90f,.61f,.15f);
 else if(Surface==TEXT("Rock"))Color=FLinearColor(.17f,.20f,.23f);
 else if(Surface==TEXT("Leaf"))Color=FLinearColor(.12f,.33f,.10f);
 else if(Surface==TEXT("Cloud"))Color=FLinearColor(.85f,.88f,.94f);
 else if(Surface==TEXT("Ice"))Color=FLinearColor(.45f,.8f,.95f);
 else if(Surface==TEXT("Ember"))Color=FLinearColor(.85f,.15f,.035f);
 auto* Material=UMaterialInstanceDynamic::Create(BaseMaterial,this);
 if(Material){Material->SetVectorParameterValue(TEXT("Color"),Color);Palette.Add(Surface,Material);}
 return Material;
}
void ACrossingMarketBlockout::Piece(const FVector& Position,const FVector& Size,UStaticMesh* Mesh,bool bSolid,FName Surface,FRotator Rotation){
 if(!Mesh)return;
 auto* Part=NewObject<UStaticMeshComponent>(this);
 AddInstanceComponent(Part);
 Part->SetupAttachment(RootComponent);
 Part->SetStaticMesh(Mesh);
 Part->SetRelativeLocation(Position);
 Part->SetRelativeScale3D(Size/100.f);
 Part->SetRelativeRotation(Rotation);
 if(auto* Material=GetSurface(Surface))Part->SetMaterial(0,Material);
 Part->SetCollisionProfileName(bSolid?TEXT("BlockAll"):TEXT("NoCollision"));
 Part->RegisterComponent();
 if(bBuildingPreview)PreviewComponents.Add(Part);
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
 if(bBuildingPreview)PreviewComponents.Add(Text);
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
 EnsureLighting();
 // Local X runs from the player spawn through the gate into the market.
 // Pawn origin is near capsule center; ground stays below its feet.
 Piece(FVector(550,0,-115),FVector(1700,1100,20),Cube,true,TEXT("Sand"));
 // City gate: columns and lintel with a clear central passage.
 for(float Y : {-220.f,220.f}) Piece(FVector(300,Y,65),FVector(90,100,320),Cube,true,TEXT("Stone"));
 Piece(FVector(300,0,250),FVector(90,540,60),Cube,true,TEXT("Stone"));
 for(float Y:{-220.f,220.f}){
  Piece(FVector(300,Y,242),FVector(115,125,32),Cube,true,TEXT("Gold"));
  Piece(FVector(300,Y,-85),FVector(135,140,35),Cube,true,TEXT("Stone"));
 }
 for(float Side:{-1.f,1.f})Piece(FVector(300,Side*405.f,45),FVector(85,255,285),Cube,true,TEXT("Stone"));
 Sign(FVector(245,0,305),TEXT("CITY GATE"),45.f);
 // Side stalls and open walking corridor.
 for(float Side : {-1.f,1.f}){
  for(float X : {570.f,880.f,1190.f}){
   const float Y=Side*340.f;
   Piece(FVector(X,Y,-45),FVector(210,130,100),Cube,true,TEXT("Wood"));
   for(float Offset : {-90.f,90.f}) Piece(FVector(X+Offset,Y,55),FVector(12,12,200),Cube,true,TEXT("Wood"));
   const FName Cloth=X<700.f?FName(TEXT("ClothRed")):(X<1000.f?FName(TEXT("ClothBlue")):FName(TEXT("ClothGreen")));
   Piece(FVector(X,Y,165),FVector(240,170,20),Cube,true,Cloth);
   for(int32 I=0;I<3;++I)Piece(FVector(X-60.f+I*60.f,Y,22),FVector(32,32,32),Sphere,false,I%2?FName(TEXT("Leaf")):FName(TEXT("Gold")));
   Piece(FVector(X,Y+Side*96.f,-65),FVector(60,48,60),Cube,true,TEXT("Wood"));
  }
 }
 Sign(FVector(470,0,170),TEXT("MARKET"),40.f);
 auto* Yemen=Person(FVector(950,-110,-65),TEXT("Yemen"));
 auto* Aseel=Person(FVector(1040,110,-65),TEXT("Aseel"));
 auto* Merchant=Person(FVector(1080,-35,-65),TEXT("Merchant"));
 if(auto* Walker=Person(FVector(500,175,-65),TEXT("Visitor")))Walker->ConfigurePatrol({FVector(0,0,0),GetActorRotation().RotateVector(FVector(190,0,0))});
 if(auto* Walker=Person(FVector(1130,-175,-65),TEXT("Shopper")))Walker->ConfigurePatrol({FVector(0,0,0),GetActorRotation().RotateVector(FVector(130,0,0))});
 Piece(FVector(850,0,120),FVector(35,35,35),Sphere,false,TEXT("Gold"));
 Sign(FVector(850,0,195),TEXT("MARKET DISPUTE"),36.f);
 Sign(FVector(850,0,150),TEXT("Approach and press E / X"),24.f);
 FActorSpawnParameters Params;
 Params.Owner=this;
 Params.SpawnCollisionHandlingOverride=ESpawnActorCollisionHandlingMethod::AlwaysSpawn;
 Encounter=GetWorld()->SpawnActor<AMarketEncounter>(GetActorTransform().TransformPosition(FVector(850,0,0)),GetActorRotation(),Params);
 if(Encounter)Encounter->SetParticipants(Yemen,Aseel,Merchant);
 BuildStoryLocations();
 Inspectable(FVector(570,-230,0),TEXT("CityGate"),NSLOCTEXT("CrossingInspect","Stall","Market stall"),NSLOCTEXT("CrossingInspect","StallDesc","The market is busy. Merchants have gathered around the dispute."));
 Inspectable(FVector(3900,-180,0),TEXT("OldHouse"),NSLOCTEXT("CrossingInspect","OldHouse","Old chest"),NSLOCTEXT("CrossingInspect","OldHouseDesc","An old chest holds records of the city's past."));
 Inspectable(FVector(5320,0,30),TEXT("Council"),NSLOCTEXT("CrossingInspect","Council","Council table"),NSLOCTEXT("CrossingInspect","CouncilDesc","The council has gathered to discuss the city's future."));
 Inspectable(FVector(6600,0,5),TEXT("Cave"),NSLOCTEXT("CrossingInspect","Key","Gate key"),NSLOCTEXT("CrossingInspect","KeyDesc","The key responds to the gate. The next decision is yours."));
}
void ACrossingMarketBlockout::Inspectable(const FVector& Position,FName Scene,const FText& Label,const FText& Description){
 const FTransform Transform(GetActorRotation()+FRotator(0,180,0),GetActorTransform().TransformPosition(Position));
 auto* A=GetWorld()->SpawnActorDeferred<ACrossingInspectable>(ACrossingInspectable::StaticClass(),Transform,this,nullptr,ESpawnActorCollisionHandlingMethod::AlwaysSpawn);
 if(!A)return;
 A->SceneId=Scene;A->Label=Label;A->Description=Description;
 UGameplayStatics::FinishSpawningActor(A,Transform);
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
  const FName Wall=FName(Set.Id)==TEXT("Cave")?FName(TEXT("Rock")):FName(TEXT("Stone"));
  Piece(O+FVector(0,0,-115),FVector(1000,900,20),Cube,true,TEXT("Sand"));
  Piece(O+FVector(430,0,55),FVector(40,900,320),Cube,true,Wall);
  for(float Side:{-1.f,1.f}) Piece(O+FVector(100,Side*430,55),FVector(700,40,320),Cube,true,Wall);
  FurnishSet(FName(Set.Id),O);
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

void ACrossingMarketBlockout::EnsureLighting(){
 bool bSun=false,bSky=false;
 for(TActorIterator<ADirectionalLight> It(GetWorld());It;++It){bSun=true;break;}
 for(TActorIterator<ASkyLight> It(GetWorld());It;++It){bSky=true;break;}
 FActorSpawnParameters Params;Params.Owner=this;
 Params.SpawnCollisionHandlingOverride=ESpawnActorCollisionHandlingMethod::AlwaysSpawn;
 if(!bSun)if(auto* Sun=GetWorld()->SpawnActor<ADirectionalLight>(GetActorLocation()+FVector(0,0,600),FRotator(-48,-35,0),Params)){
  auto* Light=Sun->GetLightComponent();
  Light->SetMobility(EComponentMobility::Movable);Light->SetIntensity(3.f);Light->SetLightColor(FLinearColor(1.f,.88f,.72f));
 }
 if(!bSky)if(auto* Sky=GetWorld()->SpawnActor<ASkyLight>(GetActorLocation()+FVector(0,0,700),FRotator::ZeroRotator,Params)){
  auto* Light=Sky->GetLightComponent();
  Light->SetMobility(EComponentMobility::Movable);Light->SetIntensity(.65f);Light->RecaptureSky();
 }
}
void ACrossingMarketBlockout::FurnishSet(FName Id,const FVector& O){
 if(Id==TEXT("Square")){
  Piece(O+FVector(250,0,-70),FVector(160,160,70),Cube,true,TEXT("Stone"));
  Piece(O+FVector(250,0,0),FVector(95,95,70),Sphere,false,TEXT("ClothBlue"));
  for(float Y:{-280.f,280.f}){
   Piece(O+FVector(100,Y,-15),FVector(32,32,180),Cube,true,TEXT("Wood"));
   Piece(O+FVector(100,Y,120),FVector(135,135,145),Sphere,false,TEXT("Leaf"));
  }
 }else if(Id==TEXT("OldHouse")){
  Piece(O+FVector(100,-260,-50),FVector(180,85,100),Cube,true,TEXT("Wood"));
  Piece(O+FVector(100,-260,4),FVector(185,88,12),Cube,true,TEXT("ClothBlue"));
  for(int32 I=0;I<3;++I)Piece(O+FVector(390,230,-50+I*75),FVector(55,180,12),Cube,true,TEXT("Wood"));
  Piece(O+FVector(370,-50,110),FVector(18,150,125),Cube,false,TEXT("Gold"));
 }else if(Id==TEXT("Council")){
  for(float Y:{-270.f,270.f}){
   Piece(O+FVector(280,Y,55),FVector(70,70,320),Cube,true,TEXT("Stone"));
   Piece(O+FVector(365,Y,85),FVector(15,90,165),Cube,false,TEXT("ClothRed"));
  }
  Piece(O+FVector(290,0,-88),FVector(200,360,35),Cube,true,TEXT("Stone"));
  Piece(O+FVector(80,0,-103),FVector(340,155,3),Cube,false,TEXT("ClothRed"));
 }else if(Id==TEXT("Cave")){
  for(float Y:{-300.f,300.f}){
   Piece(O+FVector(150,Y,30),FVector(190,180,240),Sphere,true,TEXT("Rock"));
   Piece(O+FVector(310,Y*.55f,30),FVector(65,65,185),Cube,false,TEXT("ClothBlue"),FRotator(0,0,15));
  }
  Piece(O+FVector(200,0,-85),FVector(150,150,40),Cube,true,TEXT("Rock"));
 }
}

void ACrossingMarketBlockout::ClearPreviewLocation(){
 for(const auto& Component:PreviewComponents)if(IsValid(Component.Get()))Component->DestroyComponent();
 PreviewComponents.Reset();PreviewLocation=NAME_None;bPreviewSecondCell=false;
}
bool ACrossingMarketBlockout::VisitPreviewLocation(FName SceneId){
 // Preview travel never changes story choices, save state or authored maps.
 auto* GI=GetGameInstance();
 auto* Story=GI?GI->GetSubsystem<UCrossingNarrative>():nullptr;
 if(!Story||!Story->GetCurrentNode().bEnding||!GetWorld())return false;
 auto* Pawn=UGameplayStatics::GetPlayerPawn(this,0);
 if(!Pawn)return false;
 const CrossingPreviewCatalog::FLocation* Location=nullptr;
 for(const auto& Entry:CrossingPreviewCatalog::Locations)if(FName(Entry.Id)==SceneId){Location=&Entry;break;}
 if(!Location)return false;
 // Existing story sets take precedence; other approved locations reuse one temporary preview cell.
 for(TActorIterator<ACrossingSceneAnchor> It(GetWorld());It;++It)if(It->SceneId==SceneId){
  if(!Pawn->TeleportTo(It->GetActorLocation(),It->GetActorRotation()))return false;
  ClearPreviewLocation();
  PreviewLocation=SceneId;
  if(auto* C=Cast<ACharacter>(Pawn))C->GetCharacterMovement()->StopMovementImmediately();
  if(auto* Controller=Pawn->GetController())Controller->SetControlRotation(It->GetActorRotation());
  return true;
 }
 const FVector Origin(8000,0,600);
 // Build a new cell at a second position if already visiting, to keep the current floor until teleport succeeds.
 const bool bNextSecond=!PreviewComponents.IsEmpty()&&!bPreviewSecondCell;
 const FVector Cell=Origin+(bNextSecond?FVector(1600,0,0):FVector::ZeroVector);
 TArray<TObjectPtr<USceneComponent>> Previous=MoveTemp(PreviewComponents);
 PreviewComponents.Reset();
 bBuildingPreview=true;
 for(int32 I=0;I<Location->Count;++I){
  const auto& P=Location->Parts[I];
  Piece(Cell+P.Position,P.Size,P.bSphere?Sphere.Get():Cube.Get(),P.bSolid,FName(P.Surface));
 }
 Sign(Cell+FVector(480,0,260),SceneId.ToString(),35.f);
 bBuildingPreview=false;
 if(!Pawn->TeleportTo(GetActorTransform().TransformPosition(Cell+Location->Start),GetActorRotation())){
  for(const auto& C:PreviewComponents)if(IsValid(C.Get()))C->DestroyComponent();
  PreviewComponents=MoveTemp(Previous);return false;
 }
 for(const auto& C:Previous)if(IsValid(C.Get()))C->DestroyComponent();
 PreviewLocation=SceneId;bPreviewSecondCell=bNextSecond;
 if(auto* C=Cast<ACharacter>(Pawn))C->GetCharacterMovement()->StopMovementImmediately();
 if(auto* Controller=Pawn->GetController())Controller->SetControlRotation(GetActorRotation());
 return true;
}
