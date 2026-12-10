using System;
using UnityEngine;

/// <summary>
/// Simple fuel drain while moving. Refuel at trigger stations.
/// </summary>
public class FuelSystem : MonoBehaviour
{
    public KekeController keke;
    [Range(0f, 100f)] public float fuel = 100f;
    public float drainPerSecondAtMax = 2.2f;
    public float emptySpeedFactor = 0.15f;

    public event Action<float> OnFuelChanged;
    public event Action OnEmpty;
    public event Action<string> OnToast;

    bool _emptyFired;

    void Update()
    {
        if (!keke) keke = GetComponent<KekeController>();
        if (!keke) return;

        float spd = keke.CurrentSpeed;
        if (spd > 0.5f && fuel > 0f)
        {
            float use = drainPerSecondAtMax * (spd / Mathf.Max(1f, keke.maxSpeed)) * Time.deltaTime;
            fuel = Mathf.Max(0f, fuel - use);
            OnFuelChanged?.Invoke(fuel);
        }

        if (fuel <= 0f)
        {
            // Crawl only
            if (keke.throttleInput > 0f)
                keke.SetInput(Mathf.Min(keke.throttleInput, emptySpeedFactor), keke.steerInput);
            if (!_emptyFired)
            {
                _emptyFired = true;
                OnEmpty?.Invoke();
                OnToast?.Invoke("No fuel — find PMS");
            }
        }
        else _emptyFired = false;
    }

    public void Refuel(float amount = 100f)
    {
        fuel = Mathf.Clamp(fuel + amount, 0f, 100f);
        _emptyFired = false;
        OnFuelChanged?.Invoke(fuel);
        OnToast?.Invoke("Refueled · " + Mathf.RoundToInt(fuel) + "%");
    }
}
