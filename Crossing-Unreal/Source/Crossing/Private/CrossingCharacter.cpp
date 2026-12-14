#include "CrossingCharacter.h"
#include "CrossingAppearanceProfile.h"
#include "Engine/SkeletalMesh.h"
#include "Animation/AnimBlueprintGeneratedClass.h"
#include "MarketStory.h"
#include "CrossingChapterDirector.h"
#include "MarketEncounter.h"
#include "CrossingInspectable.h"
#include "CrossingNarrative.h"
#include "CrossingPlayerController.h"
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
#include "GameFramework/Controller.h"
#include "Components/CapsuleComponent.h"
ACrossingCharacter::ACrossingCharacter() {
 PrimaryActorTick.bCanEverTick=true;
 static ConstructorHelpers::FObjectFinder<UStaticMesh> CubeAsset(TEXT("/Engine/BasicShapes/Cube.Cube"));
 static ConstructorHelpers::FObjectFinder<UStaticMesh> SphereAsset(TEXT("/Engine/BasicShapes/Sphere.Sphere"));
 PreviewCube=CubeAsset.Object; PreviewSphere=SphereAsset.Object;
 bUseControllerRotationYaw=false;
 GetCharacterMovement()->bOrientRotationToMovement=true;
 GetCharacterMovement()->RotationRate=FRotator(0,540,0);
 GetCharacterMovement()->MaxAcceleration=1400.f;
 GetCharacterMovement()->BrakingDecelerationWalking=1400.f;
 GetCharacterMovement()->JumpZVelocity=420.f;
 GetCharacterMovement()->AirControl=.25f;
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
 Input->BindAction("Jump",IE_Pressed,this,&ACrossingCharacter::StartJump);
 Input->BindAction("Jump",IE_Released,this,&ACharacter::StopJumping);
 Input->BindAction("ResetCamera",IE_Pressed,this,&ACrossingCharacter::ResetCamera);
 Input->BindAction("RestartAdventure",IE_Pressed,this,&ACrossingCharacter::RestartAdventure);
 Input->BindAxis("CameraZoom",this,&ACrossingCharacter::ZoomCamera);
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
void ACrossingCharacter::StartSprint(){bSprintHeld=true;}
void ACrossingCharacter::StopSprint(){bSprintHeld=false;GetCharacterMovement()->MaxWalkSpeed=WalkSpeed;}
void ACrossingCharacter::StartJump(){if(CanMove())Jump();}
bool ACrossingCharacter::IsInAir()const{return GetCharacterMovement()->IsFalling();}
void ACrossingCharacter::ZoomCamera(float Value){if(!FMath::IsNearlyZero(Value))DesiredCameraDistance=FMath::Clamp(DesiredCameraDistance-Value*35.f,220.f,540.f);}
void ACrossingCharacter::ResetCamera(){DesiredCameraDistance=310.f;if(Controller)Controller->SetControlRotation(FRotator(-8.f,GetActorRotation().Yaw,0.f));}
void ACrossingCharacter::SetStatus(const FText& Text){StatusMessage=Text;StatusSeconds=3.f;}
FText ACrossingCharacter::GetStatusMessage()const{return StatusSeconds>0.f?StatusMessage:FText::GetEmpty();}
void ACrossingCharacter::RestartAdventure(){
 if(auto* GI=GetGameInstance())if(auto* D=GI->GetSubsystem<UCrossingChapterDirector>()){
  if(D->RestartChapters())SetStatus(NSLOCTEXT("CrossingUI","Restarted","Adventure restarted"));
 }
}
float ACrossingCharacter::GetGroundSpeed() const{return GetVelocity().Size2D();}
bool ACrossingCharacter::ApplyAppearance(USkeletalMesh* Body,TSubclassOf<UAnimInstance> Animation){
 if(!Body||!Body->GetSkeleton())return false;
 if(Animation){if(const auto* BP=Cast<UAnimBlueprintGeneratedClass>(Animation.Get()))if(BP->GetTargetSkeleton()!=Body->GetSkeleton())return false;}
 GetMesh()->SetSkeletalMesh(Body);
 TArray<UStaticMeshComponent*> Parts; GetComponents<UStaticMeshComponent>(Parts);
 PreviewLimbs.Reset();
 for(auto* Part:Parts) if(Part->ComponentHasTag(TEXT("CrossingPreviewBody"))) Part->DestroyComponent();
 GetMesh()->SetAnimInstanceClass(Animation);
 return true;
}
void ACrossingCharacter::Interact(){
 if(!CanMove()||!GetWorld())return;
 if(const auto* PC=Cast<ACrossingPlayerController>(Controller))if(PC->IsWorldMapOpen())return;
 AMarketEncounter* Best=nullptr;
 float Distance=MAX_flt;
 for(TActorIterator<AMarketEncounter> It(GetWorld());It;++It){
 const float D=FVector::DistSquared(GetActorLocation(),It->GetActorLocation());
 const float Range=FMath::Min(InteractionRange,It->EncounterZone->GetScaledSphereRadius());
 if(D<=FMath::Square(Range)&&D<=Distance){Best=*It;Distance=D;}
 }
 if(Best&&Best->TryObserve(this)){GetCharacterMovement()->StopMovementImmediately();return;}
 if(auto* Object=FindInspectable()){const FText Result=Object->Inspect(this);if(!Result.IsEmpty())SetStatus(Result);}
}
ACrossingInspectable* ACrossingCharacter::FindInspectable()const{
 if(!GetWorld())return nullptr;
 ACrossingInspectable* Best=nullptr;float Distance=FMath::Square(InteractionRange);
 for(TActorIterator<ACrossingInspectable> It(GetWorld());It;++It){
  const float D=FVector::DistSquared(GetActorLocation(),It->GetActorLocation());
  if(D<=Distance&&It->CanInspect(this)){Best=*It;Distance=D;}
 }
 return Best;
}
void ACrossingCharacter::ChooseIntervene(){if(auto* GI=GetGameInstance())if(auto* D=GI->GetSubsystem<UCrossingChapterDirector>())D->ChooseIndex(0);}
void ACrossingCharacter::ChooseLeave(){if(auto* GI=GetGameInstance())if(auto* D=GI->GetSubsystem<UCrossingChapterDirector>())D->ChooseIndex(1);}
void ACrossingCharacter::ChooseThird(){if(auto* GI=GetGameInstance())if(auto* D=GI->GetSubsystem<UCrossingChapterDirector>())D->ChooseIndex(2);}

void ACrossingCharacter::BeginPlay(){
 Super::BeginPlay();
 GetCharacterMovement()->MaxWalkSpeed=WalkSpeed;
 if(AppearanceProfile&&!ApplyProfile(AppearanceProfile))UE_LOG(LogTemp,Warning,TEXT("Crossing appearance rejected: %s"),*GetName());
 if(!GetMesh()->GetSkeletalMeshAsset())BuildPreviewBody();
}
UStaticMeshComponent* ACrossingCharacter::AddPreviewPart(UStaticMesh* Shape,const FVector& Position,const FVector& Scale){
 if(!Shape)return nullptr;
 auto* Part=NewObject<UStaticMeshComponent>(this);
 AddInstanceComponent(Part);Part->ComponentTags.Add(TEXT("CrossingPreviewBody"));
 Part->SetupAttachment(RootComponent);Part->SetStaticMesh(Shape);
 Part->SetRelativeLocation(Position);Part->SetRelativeScale3D(Scale);
 Part->SetCollisionEnabled(ECollisionEnabled::NoCollision);
 Part->RegisterComponent();return Part;
}
void ACrossingCharacter::BuildPreviewBody(){
 // Temporary articulated proxy for testing movement, not realistic character art.
 const float Feet=-GetCapsuleComponent()->GetUnscaledCapsuleHalfHeight();
 AddPreviewPart(PreviewSphere,FVector(0,0,Feet+155),FVector(.30,.27,.30));
 AddPreviewPart(PreviewCube,FVector(0,0,Feet+112),FVector(.25,.40,.55));
 for(float Side:{-1.f,1.f}){
  PreviewLimbs.Add(AddPreviewPart(PreviewCube,FVector(0,Side*25,Feet+100),FVector(.15,.15,.58)));
  PreviewLimbs.Add(AddPreviewPart(PreviewCube,FVector(0,Side*11,Feet+40),FVector(.18,.18,.76)));
 }
}
void ACrossingCharacter::Tick(float DeltaSeconds){
 Super::Tick(DeltaSeconds);
 StatusSeconds=FMath::Max(0.f,StatusSeconds-DeltaSeconds);
 GetCharacterMovement()->MaxWalkSpeed=bSprintHeld&&CanMove()?SprintSpeed:WalkSpeed;
 CameraBoom->TargetArmLength=FMath::FInterpTo(CameraBoom->TargetArmLength,DesiredCameraDistance,DeltaSeconds,10.f);
 if(PreviewLimbs.Num()==4){
  const float Speed=GetGroundSpeed();
  const float Weight=FMath::Clamp(Speed/FMath::Max(WalkSpeed,1.f),0.f,1.f);
  if(Speed>5.f&&!IsInAir())PreviewPhase+=DeltaSeconds*(bSprintHeld?12.f:8.f);
  const float Swing=IsInAir()?0.f:FMath::Sin(PreviewPhase)*28.f*Weight;
  const float Angles[]={Swing,-Swing,-Swing,Swing};
  for(int32 I=0;I<4;++I)if(IsValid(PreviewLimbs[I].Get()))PreviewLimbs[I]->SetRelativeRotation(FRotator(Angles[I],0,0));
 }
}

bool ACrossingCharacter::ApplyProfile(UCrossingAppearanceProfile* Profile){
 if(!Profile||(!Profile->CharacterId.IsNone()&&Profile->CharacterId!=TEXT("Khaled")))return false;
 auto* Body=Profile->Body.LoadSynchronous();
 auto* Animation=Profile->Animation.LoadSynchronous();
 if(!Profile->Animation.IsNull()&&!Animation)return false;
 if(!ApplyAppearance(Body,Animation))return false;
 GetMesh()->SetRelativeTransform(Profile->MeshTransform);
 GetMesh()->SetForcedLOD(Profile->ForcedLOD);
 AppearanceProfile=Profile;return true;
}
void ACrossingCharacter::QuickSave(){if(auto* GI=GetGameInstance())if(auto* D=GI->GetSubsystem<UCrossingChapterDirector>()){
 const bool bOK=D->SaveChapters(TEXT("QuickSave"));SetStatus(bOK?NSLOCTEXT("CrossingUI","Saved","Progress saved"):NSLOCTEXT("CrossingUI","SaveFailed","Save failed"));
}}
void ACrossingCharacter::QuickLoad(){if(auto* GI=GetGameInstance())if(auto* D=GI->GetSubsystem<UCrossingChapterDirector>()){
 const bool bOK=D->LoadChapters(TEXT("QuickSave"));SetStatus(bOK?NSLOCTEXT("CrossingUI","Loaded","Progress loaded"):NSLOCTEXT("CrossingUI","LoadFailed","No compatible save found"));
}}
