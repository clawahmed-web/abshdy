#include "CrossingCharacter.h"
#include "CrossingAppearanceProfile.h"
#include "Engine/SkeletalMesh.h"
#include "Animation/AnimBlueprintGeneratedClass.h"
#include "MarketStory.h"
#include "CrossingChapterDirector.h"
#include "MarketEncounter.h"
#include "Camera/CameraComponent.h"
#include "GameFramework/SpringArmComponent.h"
#include "GameFramework/CharacterMovementComponent.h"
#include "Components/InputComponent.h"
#include "Components/SkeletalMeshComponent.h"
#include "Animation/AnimInstance.h"
#include "Engine/GameInstance.h"
#include "Engine/World.h"
#include "EngineUtils.h"
#include "Components/StaticMeshComponent.h"
#include "Components/SphereComponent.h"
#include "UObject/ConstructorHelpers.h"
#include "Engine/StaticMesh.h"
ACrossingCharacter::ACrossingCharacter() {
 bUseControllerRotationYaw=false;
 GetCharacterMovement()->bOrientRotationToMovement=true;
 GetCharacterMovement()->RotationRate=FRotator(0,540,0);
 GetCharacterMovement()->MaxWalkSpeed=WalkSpeed;
 CameraBoom=CreateDefaultSubobject<USpringArmComponent>(TEXT("CameraBoom"));
 CameraBoom->SetupAttachment(RootComponent);
 CameraBoom->TargetArmLength=310.f;
 CameraBoom->SocketOffset=FVector(0,55,65);
 CameraBoom->bUsePawnControlRotation=true;
 CameraBoom->bDoCollisionTest=true;
 CameraBoom->ProbeSize=12.f;
 CameraBoom->bEnableCameraLag=true;
 CameraBoom->CameraLagSpeed=12.f;
 FollowCamera=CreateDefaultSubobject<UCameraComponent>(TEXT("FollowCamera"));
 FollowCamera->SetupAttachment(CameraBoom,USpringArmComponent::SocketName);
 FollowCamera->bUsePawnControlRotation=false;
 FollowCamera->SetFieldOfView(75.f);
}
void ACrossingCharacter::SetupPlayerInputComponent(UInputComponent* Input) {
 Super::SetupPlayerInputComponent(Input);
 Input->BindAction("QuickSave",IE_Pressed,this,&ACrossingCharacter::QuickSave);
 Input->BindAction("QuickLoad",IE_Pressed,this,&ACrossingCharacter::QuickLoad);
 Input->BindAxis("MoveForward",this,&ACrossingCharacter::MoveForward);
 Input->BindAxis("MoveRight",this,&ACrossingCharacter::MoveRight);
 Input->BindAxis("Turn",this,&APawn::AddControllerYawInput);
 Input->BindAxis("LookUp",this,&APawn::AddControllerPitchInput);
 Input->BindAction("Sprint",IE_Pressed,this,&ACrossingCharacter::StartSprint);
 Input->BindAction("Sprint",IE_Released,this,&ACrossingCharacter::StopSprint);
 Input->BindAction("Interact",IE_Pressed,this,&ACrossingCharacter::Interact);
 Input->BindAction("Intervene",IE_Pressed,this,&ACrossingCharacter::ChooseIntervene);
 Input->BindAction("Leave",IE_Pressed,this,&ACrossingCharacter::ChooseLeave);
 Input->BindAction("ThirdChoice",IE_Pressed,this,&ACrossingCharacter::ChooseThird);
}
bool ACrossingCharacter::CanMove() const {
 const UGameInstance* GI=GetGameInstance();
 const UMarketStory* S=GI?GI->GetSubsystem<UMarketStory>():nullptr;
 return !S || S->GetStage()!=EMarketStage::Decision;
}
void ACrossingCharacter::MoveForward(float Value) {
 if(Controller && CanMove()) AddMovementInput(FRotationMatrix(FRotator(0,Controller->GetControlRotation().Yaw,0)).GetUnitAxis(EAxis::X),Value);
}
void ACrossingCharacter::MoveRight(float Value) {
 if(Controller && CanMove()) AddMovementInput(FRotationMatrix(FRotator(0,Controller->GetControlRotation().Yaw,0)).GetUnitAxis(EAxis::Y),Value);
}
void ACrossingCharacter::StartSprint(){GetCharacterMovement()->MaxWalkSpeed=SprintSpeed;}
void ACrossingCharacter::StopSprint(){GetCharacterMovement()->MaxWalkSpeed=WalkSpeed;}
float ACrossingCharacter::GetGroundSpeed() const{return GetVelocity().Size2D();}
bool ACrossingCharacter::ApplyAppearance(USkeletalMesh* Body,TSubclassOf<UAnimInstance> Animation){
 if(!Body||!Body->GetSkeleton())return false;
 if(Animation){if(const auto* BP=Cast<UAnimBlueprintGeneratedClass>(Animation.Get()))if(BP->GetTargetSkeleton()!=Body->GetSkeleton())return false;}
 GetMesh()->SetSkeletalMesh(Body);
 TArray<UStaticMeshComponent*> Parts; GetComponents<UStaticMeshComponent>(Parts);
 for(auto* Part:Parts) if(Part->ComponentHasTag(TEXT("CrossingPreviewBody"))) Part->DestroyComponent();
 GetMesh()->SetAnimInstanceClass(Animation);
 return true;
}
void ACrossingCharacter::Interact(){
 if(!CanMove()||!GetWorld())return;
 AMarketEncounter* Best=nullptr;
 float Distance=MAX_flt;
 for(TActorIterator<AMarketEncounter> It(GetWorld());It;++It){
 const float D=FVector::DistSquared(GetActorLocation(),It->GetActorLocation());
 const float Range=FMath::Min(InteractionRange,It->EncounterZone->GetScaledSphereRadius());
 if(D<=FMath::Square(Range)&&D<=Distance){Best=*It;Distance=D;}
 }
 if(Best&&Best->TryObserve(this))GetCharacterMovement()->StopMovementImmediately();
}
void ACrossingCharacter::ChooseIntervene(){if(auto* GI=GetGameInstance())if(auto* D=GI->GetSubsystem<UCrossingChapterDirector>())D->ChooseIndex(0);}
void ACrossingCharacter::ChooseLeave(){if(auto* GI=GetGameInstance())if(auto* D=GI->GetSubsystem<UCrossingChapterDirector>())D->ChooseIndex(1);}
void ACrossingCharacter::ChooseThird(){if(auto* GI=GetGameInstance())if(auto* D=GI->GetSubsystem<UCrossingChapterDirector>())D->ChooseIndex(2);}

void ACrossingCharacter::BeginPlay(){
 Super::BeginPlay();
 GetCharacterMovement()->MaxWalkSpeed=WalkSpeed;
 if(AppearanceProfile&&!ApplyProfile(AppearanceProfile))UE_LOG(LogTemp,Warning,TEXT("Crossing appearance rejected: %s"),*GetName());
 if(!GetMesh()->GetSkeletalMeshAsset()){
  // A visible temporary player locator, never presented as final Khaled art.
  auto* Shape=LoadObject<UStaticMesh>(nullptr,TEXT("/Engine/BasicShapes/Cylinder.Cylinder"));
  if(Shape){
   auto* Preview=NewObject<UStaticMeshComponent>(this);
   AddInstanceComponent(Preview); Preview->ComponentTags.Add(TEXT("CrossingPreviewBody"));
   Preview->SetupAttachment(RootComponent); Preview->SetStaticMesh(Shape);
   Preview->SetRelativeScale3D(FVector(.40f,.40f,1.50f));
   Preview->SetCollisionEnabled(ECollisionEnabled::NoCollision);
   Preview->RegisterComponent();
  }
 }
}
bool ACrossingCharacter::ApplyProfile(UCrossingAppearanceProfile* Profile){
 if(!Profile||!ApplyAppearance(Profile->Body.LoadSynchronous(),Profile->Animation.LoadSynchronous()))return false;
 GetMesh()->SetRelativeTransform(Profile->MeshTransform);
 GetMesh()->SetForcedLOD(Profile->ForcedLOD);
 AppearanceProfile=Profile;return true;
}
void ACrossingCharacter::QuickSave(){if(auto* GI=GetGameInstance())if(auto* D=GI->GetSubsystem<UCrossingChapterDirector>())UE_LOG(LogTemp,Display,TEXT("Crossing quick save: %d"),D->SaveChapters(TEXT("QuickSave")));}
void ACrossingCharacter::QuickLoad(){if(auto* GI=GetGameInstance())if(auto* D=GI->GetSubsystem<UCrossingChapterDirector>())UE_LOG(LogTemp,Display,TEXT("Crossing quick load: %d"),D->LoadChapters(TEXT("QuickSave")));}
