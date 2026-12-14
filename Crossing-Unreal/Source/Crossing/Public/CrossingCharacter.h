#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Character.h"
#include "CrossingCharacter.generated.h"
class USpringArmComponent;
class ACrossingInspectable;
class UCameraComponent;
class UAnimInstance;
class USkeletalMesh;
class UStaticMesh;
class UStaticMeshComponent;
class UCrossingAppearanceProfile;
UCLASS(Blueprintable)
class CROSSING_API ACrossingCharacter : public ACharacter {
 GENERATED_BODY()
public:
 ACrossingCharacter();
 virtual void BeginPlay() override;
 virtual void Tick(float DeltaSeconds) override;
 UPROPERTY(EditAnywhere, BlueprintReadOnly, Category="Crossing|Character") TObjectPtr<UCrossingAppearanceProfile> AppearanceProfile;
 UFUNCTION(BlueprintCallable, Category="Crossing|Character") bool ApplyProfile(UCrossingAppearanceProfile* Profile);
 UFUNCTION(BlueprintCallable, Category="Crossing|Save") void QuickSave();
 UFUNCTION(BlueprintCallable, Category="Crossing|Save") void QuickLoad();
 virtual void SetupPlayerInputComponent(UInputComponent* Input) override;
 UFUNCTION(BlueprintCallable, Category="Crossing|Character") bool ApplyAppearance(USkeletalMesh* Body, TSubclassOf<UAnimInstance> Animation);
 UFUNCTION(BlueprintPure, Category="Crossing|Animation") float GetGroundSpeed() const;
 UFUNCTION(BlueprintCallable, Category="Crossing|Control") void MoveForward(float Value);
 UFUNCTION(BlueprintCallable, Category="Crossing|Control") void MoveRight(float Value);
 UFUNCTION(BlueprintCallable, Category="Crossing|Control") void StartSprint();
 UFUNCTION(BlueprintCallable, Category="Crossing|Control") void StopSprint();
 UFUNCTION(BlueprintCallable, Category="Crossing|Interaction") void Interact();
 UFUNCTION(BlueprintPure, Category="Crossing|Interaction") ACrossingInspectable* FindInspectable()const;
 UFUNCTION(BlueprintCallable, Category="Crossing|Story") void ChooseIntervene();
 UFUNCTION(BlueprintCallable, Category="Crossing|Story") void ChooseLeave();
 UFUNCTION(BlueprintCallable, Category="Crossing|Story") void ChooseThird();
 UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category="Crossing|Camera") TObjectPtr<USpringArmComponent> CameraBoom;
 UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category="Crossing|Camera") TObjectPtr<UCameraComponent> FollowCamera;
 UPROPERTY(EditDefaultsOnly, Category="Crossing|Control") float WalkSpeed = 240.f;
 UPROPERTY(EditDefaultsOnly, Category="Crossing|Control") float SprintSpeed = 520.f;
 UPROPERTY(EditDefaultsOnly, Category="Crossing|Interaction") float InteractionRange = 260.f;
 UFUNCTION(BlueprintCallable, Category="Crossing|Camera") void ZoomCamera(float Value);
 UFUNCTION(BlueprintCallable, Category="Crossing|Camera") void ResetCamera();
 UFUNCTION(BlueprintCallable, Category="Crossing|Control") void StartJump();
 UFUNCTION(BlueprintCallable, Category="Crossing|Story") void RestartAdventure();
 UFUNCTION(BlueprintPure, Category="Crossing|Animation") bool IsInAir() const;
 UFUNCTION(BlueprintPure, Category="Crossing|Save") FText GetStatusMessage() const;
private:
 UPROPERTY() TObjectPtr<UStaticMesh> PreviewCube;
 UPROPERTY() TObjectPtr<UStaticMesh> PreviewSphere;
 UPROPERTY() TArray<TObjectPtr<UStaticMeshComponent>> PreviewLimbs;
 UPROPERTY() FText StatusMessage;
 float StatusSeconds=0.f;
 float PreviewPhase=0.f;
 float DesiredCameraDistance=310.f;
 bool bSprintHeld=false;
 bool CanMove() const;
 void BuildPreviewBody();
 void SetStatus(const FText& Text);
 UStaticMeshComponent* AddPreviewPart(UStaticMesh* Shape,const FVector& Position,const FVector& Scale);
};
