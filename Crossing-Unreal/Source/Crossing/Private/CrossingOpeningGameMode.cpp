#include "CrossingOpeningGameMode.h"
#include "CrossingOpeningHUD.h"
#include "CrossingCharacter.h"
#include "Engine/StaticMeshActor.h"
#include "Engine/StaticMesh.h"
#include "Engine/World.h"
#include "Components/StaticMeshComponent.h"
#include "GameFramework/PlayerController.h"
#include "GameFramework/CharacterMovementComponent.h"
#include "Camera/PlayerCameraManager.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "Materials/MaterialInterface.h"
#include "InputCoreTypes.h"
#include "UObject/ConstructorHelpers.h"
ACrossingOpeningGameMode::ACrossingOpeningGameMode(){
 DefaultPawnClass=ACrossingCharacter::StaticClass();HUDClass=ACrossingOpeningHUD::StaticClass();
 PrimaryActorTick.bCanEverTick=true;
 static ConstructorHelpers::FObjectFinder<UStaticMesh> C(TEXT("/Engine/BasicShapes/Cube.Cube"));
 static ConstructorHelpers::FObjectFinder<UStaticMesh> S(TEXT("/Engine/BasicShapes/Sphere.Sphere"));
 static ConstructorHelpers::FObjectFinder<UMaterialInterface> M(TEXT("/Engine/BasicShapes/BasicShapeMaterial.BasicShapeMaterial"));
 Cube=C.Object;Sphere=S.Object;Material=M.Object;
}
void ACrossingOpeningGameMode::RestartPlayer(AController* NewPlayer){
 Super::RestartPlayer(NewPlayer);
 if(!IsValid(NewPlayer)||!IsValid(NewPlayer->GetPawn())||bBuilt)return;
 Origin=NewPlayer->GetPawn()->GetActorLocation();Build();bBuilt=true;
 NewPlayer->SetControlRotation(FRotator(-8,0,0));
}
void ACrossingOpeningGameMode::Piece(const FVector& Pos,const FVector& Size,const FLinearColor& Color,bool bSolid,bool bRound){
 auto* Mesh=bRound?Sphere.Get():Cube.Get();if(!Mesh||!GetWorld())return;
 FActorSpawnParameters Params;Params.SpawnCollisionHandlingOverride=ESpawnActorCollisionHandlingMethod::AlwaysSpawn;
 auto* A=GetWorld()->SpawnActor<AStaticMeshActor>(Origin+Pos,FRotator::ZeroRotator,Params);if(!A)return;
 auto* Component=A->GetStaticMeshComponent();Component->SetMobility(EComponentMobility::Movable);Component->SetStaticMesh(Mesh);
 A->SetActorScale3D(Size/100.f);Component->SetCollisionEnabled(bSolid?ECollisionEnabled::QueryAndPhysics:ECollisionEnabled::NoCollision);
 if(Material){auto* MID=UMaterialInstanceDynamic::Create(Material,A);if(MID){MID->SetVectorParameterValue(TEXT("Color"),Color);Component->SetMaterial(0,MID);}}
 Geometry.Add(A);
}
void ACrossingOpeningGameMode::Build(){
 const FLinearColor Earth(.22f,.11f,.04f),Crop(.15f,.36f,.08f),Water(.03f,.25f,.48f),Sand(.65f,.43f,.22f),Stone(.44f,.37f,.29f);
 // Farm and canal in a single continuous cell; water is a visual proxy, not fluid simulation.
 Piece(FVector(0,0,-110),FVector(2000,1300,30),Earth);
 Piece(FVector(300,0,-92),FVector(1250,180,6),Sand,false);
 for(float Side:{-1.f,1.f})for(int32 I=0;I<8;++I){
  Piece(FVector(-250+I*130,Side*350,-80),FVector(90,360,22),Crop,false);
 }
 Piece(FVector(940,0,-80),FVector(70,1300,60),Stone);
 Piece(FVector(1130,0,-80),FVector(70,1300,60),Stone);
 Piece(FVector(1035,0,-85),FVector(120,1300,8),Water,false);
 Piece(FVector(1035,0,30),FVector(50,50,50),FLinearColor(.2f,.8f,1.f),false,true);
 // A separate desert cell, with a visible city-wall skyline.
 Piece(FVector(5000,0,-110),FVector(4000,2200,30),Sand);
 for(float Side:{-1.f,1.f}){
  Piece(FVector(6400,Side*530,100),FVector(160,800,390),Stone);
  Piece(FVector(6300,Side*150,100),FVector(220,180,390),Stone);
  Piece(FVector(6400,Side*900,150),FVector(240,240,490),Stone);
 }
 Piece(FVector(6400,0,260),FVector(160,300,60),Stone);
}
bool ACrossingOpeningGameMode::MoveTo(const FVector& Pos){
 auto* PC=GetWorld()?GetWorld()->GetFirstPlayerController():nullptr;
 auto* Pawn=PC?PC->GetPawn():nullptr;
 if(!Pawn||!Pawn->TeleportTo(Origin+Pos,FRotator::ZeroRotator))return false;
 if(auto* C=Cast<ACharacter>(Pawn))C->GetCharacterMovement()->StopMovementImmediately();
 PC->SetControlRotation(FRotator(-8,0,0));
 if(PC->PlayerCameraManager)PC->PlayerCameraManager->StartCameraFade(1,0,.5f,FLinearColor::Black,false,false);
 return true;
}
bool ACrossingOpeningGameMode::ChooseOpening(int32 Index){
 if(!bBuilt)return false;
 if(Stage==ECrossingOpeningStage::Farm){
  if(Index==0){if(!MoveTo(FVector(760,0,0)))return false;Stage=ECrossingOpeningStage::Canal;return true;}
  if(Index==1){Stage=ECrossingOpeningStage::HomeEnd;return true;}
 }
 if(Stage==ECrossingOpeningStage::Canal&&Index==0){if(!MoveTo(FVector(3900,0,0)))return false;Stage=ECrossingOpeningStage::Desert;return true;}
 if(Stage==ECrossingOpeningStage::HomeEnd&&Index==0){if(!MoveTo(FVector::ZeroVector))return false;Stage=ECrossingOpeningStage::Farm;return true;}
 return false;
}
void ACrossingOpeningGameMode::Tick(float DeltaSeconds){
 Super::Tick(DeltaSeconds);
 if(auto* PC=GetWorld()?GetWorld()->GetFirstPlayerController():nullptr){
  if(PC->WasInputKeyJustPressed(EKeys::One))ChooseOpening(0);
  else if(PC->WasInputKeyJustPressed(EKeys::Two))ChooseOpening(1);
 }
}
