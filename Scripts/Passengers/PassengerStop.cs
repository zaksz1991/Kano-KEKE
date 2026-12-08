using UnityEngine;

/// <summary>
/// Green pad stop: player must be slow + near to board.
/// Put on a trigger collider at the roadside. Assign passenger visual (GLB child).
/// </summary>
[RequireComponent(typeof(Collider))]
public class PassengerStop : MonoBehaviour
{
    public string passengerName = "Passenger";
    public string destination = "Kurmi Market";
    public int fare = 300;
    public float boardMaxSpeed = 4f;
    public float boardRadius = 4.5f;

    public GameObject visualRoot; // hide on board
    public bool taken;

    void Reset()
    {
        var c = GetComponent<Collider>();
        c.isTrigger = true;
    }

    void OnTriggerStay(Collider other)
    {
        if (taken) return;
        var keke = other.GetComponentInParent<KekeController>();
        if (!keke) return;
        if (keke.CurrentSpeed > boardMaxSpeed) return;

        var shift = other.GetComponentInParent<ShiftPassengerHold>();
        if (!shift) shift = FindFirstObjectByType<ShiftPassengerHold>();
        if (!shift || !shift.CanBoard) return;

        if (shift.TryBoard(passengerName, destination, fare))
        {
            taken = true;
            if (visualRoot) visualRoot.SetActive(false);
            else gameObject.SetActive(false);
        }
    }
}
